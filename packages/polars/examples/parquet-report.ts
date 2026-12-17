import assert from "node:assert/strict"
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

// The query only needs title and units. The receipt number stays in the archive.
const sales = [
  { title: "Relay", units: 2, receipt: "r01" },
  { title: "Orbit", units: 2, receipt: "r02" },
  { title: "Relay", units: 1, receipt: "r03" },
  { title: "Mono", units: 0, receipt: "r04" },
]
type Sale = Pick<typeof sales[number], "title" | "units">

class Paid extends Frame.Filter("side-b/Paid", {
  requires: { units: Schema.Number },
  where: $ => $.units.gt(0),
}) {}

const report = <E, R>(source: Frame<Sale, E, R>) => source.pipe(
  Frame.where(Paid),
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({ sold: Frame.sum($.units) })),
  Frame.orderBy($ => [$.sold.desc(), $.title.asc()]),
)

const example = Effect.gen(function*() {
  const local = yield* report(Frame.fromRows(sales)).pipe(Frame.collect, Effect.provide(Frame.local))
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const path = join(dir, "sales.parquet")
  yield* Effect.try(() => pl.DataFrame(sales).withColumns(pl.col("units").cast(pl.Float64)).writeParquet(path))
  const archive = Parquet.scan<Sale>(path, { title: true, units: true })
  const rows = yield* report(archive).pipe(Frame.collect)
  assert.deepEqual(rows, local)
  assert.deepEqual(rows, [{ title: "Relay", sold: 3 }, { title: "Orbit", sold: 2 }])
  return rows
})

const live = Layer.merge(Polars.layerReadOnly, NodeFiles.layerFileSystem)
console.table(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
