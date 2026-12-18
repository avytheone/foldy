import { example } from "./program.ts"

const bytes = (symbols: string, type: string, sink: string, expected: string) =>
  example(symbols, `import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, type ByteDestination, type ` + type + ` } from "@foldy/io"

const data = Frame.fromRows([{ n: 2 }])
const target = {
  name: "response", sink: Sink.collect<Uint8Array>(),
} satisfies ByteDestination<readonly Uint8Array[]>
const write = ` + sink + `
const result = data.pipe(
  Frame.run(write),
  Effect.flatMap(chunks =>
    Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))`, expected)

export const writerPrograms = [
  bytes("Destination.csv Destination ByteDestination CsvDestinationOptions", "CsvDestinationOptions", `Destination.csv(target, {
  schema: Schema.Struct({ n: Schema.NumberFromString }),
  columns: ["n"],
} satisfies CsvDestinationOptions<{ n: number }, { n: string }>)`, "n\n2\n"),
  bytes("Destination.jsonl JsonlDestinationOptions", "JsonlDestinationOptions", `Destination.jsonl(target, {
  schema: Schema.Struct({ n: Schema.Number }),
} satisfies JsonlDestinationOptions<{ n: number }>)`, '{"n":2}\n'),
  example("NodeFiles.layer NodeFiles", `import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const schema = Schema.Struct({ n: Schema.Number })
const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/events.jsonl"
  const input = Frame.fromRows([{ n: 3 }])
  yield* Frame.run(input, Destination.jsonl(path, { schema }))
  return yield* Frame.collect(Source.jsonl(path, { schema }))
})
const live = Layer.merge(Frame.local, NodeFiles.layer)
const result = await Effect.runPromise(demo.pipe(
  Effect.scoped, Effect.provide(live),
))
console.log(JSON.stringify(result))`, [{ n: 3 }]),
  example("NodeFiles.layerFileSystem", `import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/input.csv"
  yield* fs.writeFileString(path, "n\\n2\\n")
  const schema = Schema.Struct({ n: Schema.NumberFromString })
  return yield* Frame.collect(Source.csv(path, { schema }))
})
const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
const result = await Effect.runPromise(demo.pipe(
  Effect.scoped, Effect.provide(live),
))
console.log(JSON.stringify(result))`, [{ n: 2 }]),
  example("FileWriter.sink FileTarget NodeFiles.layerWriter", `import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Stream } from "effect"
import { FileWriter, type FileTarget } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const file: FileTarget = { path: join(dir, "text"), mode: "create" }
  const write = Stream.make("hello").pipe(
    Stream.encodeText,
    Stream.run(FileWriter.sink(file)),
    Effect.provide(NodeFiles.layerWriter),
  )
  await Effect.runPromise(write)
  console.log(JSON.stringify(await readFile(file.path, "utf8")))
} finally {
  await rm(dir, { recursive: true })
}`, "hello"),
  example("FileWriter FileWriterService StagedFile", `import { Effect, FileSystem, Stream } from "effect"
import { FileWriter, type FileWriterService, type StagedFile } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/note"
  const writer: FileWriterService = yield* FileWriter
  yield* writer.publish({ path, mode: "create" }, (file: StagedFile) =>
    Stream.make("done").pipe(Stream.encodeText, Stream.run(file.sink)))
  return yield* fs.readFileString(path)
})
const run = demo.pipe(Effect.scoped, Effect.provide(NodeFiles.layer))
console.log(JSON.stringify(await Effect.runPromise(run)))`, "done"),
  example("FileWriter.make FileWriter.of", `import { Effect, FileSystem, Layer, Path, Stream } from "effect"
import { FileWriter } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/note"
  const base = yield* FileWriter.make
  let published = 0
  const writer = FileWriter.of({
    publish: (target, stage) => base.publish(target, stage).pipe(
      Effect.tap(() => Effect.sync(() => { published++ })),
    ),
  })
  const write = Stream.make("first").pipe(
    Stream.encodeText,
    Stream.run(FileWriter.sink({ path, mode: "create" })),
    Effect.provideService(FileWriter, writer),
  )
  yield* write
  const again = yield* Effect.flip(write)
  return { published, error: again._tag }
})
const services = Layer.merge(Path.layer, NodeFiles.layerFileSystem)
const run = demo.pipe(Effect.scoped, Effect.provide(services))
console.log(JSON.stringify(await Effect.runPromise(run)))`, { published: 1, error: "TargetExists" }),
  example("FileWriter.layer", `import { Effect, FileSystem, Layer, Path, Stream } from "effect"
import { FileWriter } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const services = Layer.merge(Path.layer, NodeFiles.layerFileSystem)
const live = FileWriter.layer.pipe(Layer.provideMerge(services))
const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/status"
  const write = (value: string) => Stream.make(value).pipe(
    Stream.encodeText,
    Stream.run(FileWriter.sink({ path, mode: "replace" })),
  )
  yield* write("pending")
  yield* write("ready")
  return yield* fs.readFileString(path)
})
const run = demo.pipe(Effect.scoped, Effect.provide(live))
console.log(JSON.stringify(await Effect.runPromise(run)))`, "ready"),
  example("WriteError FileError", `import { Effect, FileSystem, Stream } from "effect"
import { FileWriter, WriteError, type FileError } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const file = FileWriter.sink({ path: dir + "/absent/a", mode: "create" })
  const error: FileError = yield* Effect.flip(Stream.run(Stream.empty, file))
  return error instanceof WriteError ? error.operation : error._tag
})
const run = demo.pipe(Effect.scoped, Effect.provide(NodeFiles.layer))
console.log(JSON.stringify(await Effect.runPromise(run)))`, "stage"),
]
