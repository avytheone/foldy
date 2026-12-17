import assert from "node:assert/strict"
import { join } from "node:path"
import { Effect, FileSystem, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const source = join(dir, "sales.parquet")
  const output = join(dir, "sold.parquet")
  yield* Effect.try(() => pl.DataFrame({ title: ["Relay", "Orbit", "Relay"], units: [2, 2, 1] })
    .withColumns(pl.col("units").cast(pl.Float64)).writeParquet(source))

  const sales = Parquet.scan<{ title: string; units: number }>(source, { title: true, units: true })
  const report = sales.pipe(
    Frame.groupBy($ => ({ title: $.title })),
    Frame.summarize($ => ({ sold: Frame.sum($.units) })),
  )
  // The write stays in Polars. Only the verification query returns rows to this program.
  yield* report.pipe(Frame.write(Parquet.target(output)))
  const saved = Parquet.scan<{ title: string; sold: number }>(output, { title: true, sold: true })
  const rows = yield* saved.pipe(Frame.orderBy($ => [$.title.asc()]), Frame.collect)
  assert.deepEqual(rows, [{ title: "Orbit", sold: 2 }, { title: "Relay", sold: 3 }])
  return rows
})

const live = Layer.merge(Polars.layer, NodeFiles.layerFileSystem)
console.table(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
