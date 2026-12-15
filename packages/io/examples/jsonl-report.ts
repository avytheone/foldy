import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Agg, Frame, Rows } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const Sale = Schema.Struct({ title: Schema.String, units: Schema.Finite })
const daily = (path: string) => Source.jsonl(path, { schema: Sale }).pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({ sold: Agg.sum($.units) })),
  Rows.orderBy($ => [$.title.asc()]),
  Frame.collect,
  Effect.catchTag("RecordError", error => Effect.succeed({
    reason: error.reason, line: error.address.record,
  })),
)

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const path = join(dir, "till.jsonl")
  const start = '{"title":"Relay","units":2}\n{"title":"Orbit","units":1}\n'
  yield* fs.writeFileString(path, start + '{"title":"Relay"}\n')
  const problem = yield* daily(path)
  yield* fs.writeFileString(path, start + '{"title":"Relay","units":1}\n')
  return { problem, corrected: yield* daily(path) }
})

const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
console.log(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
