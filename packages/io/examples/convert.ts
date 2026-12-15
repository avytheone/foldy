import { deepStrictEqual } from "node:assert"
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame, Rows } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const JsonRow = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const CsvRow = Schema.Struct({ title: Schema.String, copies: Schema.FiniteFromString })

export const exportList = (from: string, to: string) => Source.jsonl(from, { schema: JsonRow }).pipe(
  Rows.where($ => $.copies.lt(3)),
  Frame.run(Destination.csv(to, { schema: CsvRow, columns: ["title", "copies"] })),
)

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const input = join(dir, "stock.jsonl")
  const output = join(dir, "reorder.csv")
  yield* fs.writeFileString(input, '{"title":"Dunes","copies":6}\n{"title":"Relay, Live","copies":1}\n')
  yield* exportList(input, output)
  const saved = yield* Source.csv(output, { schema: CsvRow }).pipe(Frame.collect)
  deepStrictEqual(saved, [{ title: "Relay, Live", copies: 1 }])
  const secondRun = yield* exportList(input, output).pipe(Effect.flip)
  return { csv: yield* fs.readFileString(output), secondRun: secondRun._tag }
})

const live = Layer.merge(Frame.local, NodeFiles.layer)
console.log(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
