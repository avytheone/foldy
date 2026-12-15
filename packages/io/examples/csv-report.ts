import { deepStrictEqual } from "node:assert"
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame, Rows } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

// A blank inventory cell means nobody counted. Reject it before converting to a number.
const Count = Schema.String.check(Schema.isPattern(/^\d+$/)).pipe(Schema.decodeTo(Schema.FiniteFromString))
const Stock = Schema.Struct({ title: Schema.String, copies: Count })

const low = <E, R>(stock: Frame<typeof Stock.Type, E, R>) => stock.pipe(
  Rows.where($ => $.copies.lt(3)),
  Rows.orderBy($ => [$.copies.asc(), $.title.asc()]),
  Frame.collect,
)

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const path = join(dir, "stock.csv")
  yield* fs.writeFileString(path, 'title,copies\r\nOrbit,2\r\n"Relay, Live",1\r\nDunes,6\r\n')
  const rows = yield* low(Source.csv(path, { schema: Stock }))
  const reference = yield* low(Frame.fromRows([
    { title: "Orbit", copies: 2 }, { title: "Relay, Live", copies: 1 }, { title: "Dunes", copies: 6 },
  ]))
  deepStrictEqual(rows, reference)
  return rows
})

const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
console.table(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
