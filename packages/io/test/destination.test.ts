import { join } from "node:path"
import { expect, it, layer } from "@effect/vitest"
import { Deferred, Effect, Exit, Fiber, FileSystem, Layer, Schema, Sink, Stream } from "effect"
import { Frame, Rows } from "@foldy/frame"
import { Destination, FileWriter, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const schema = Schema.Struct({ id: Schema.String, n: Schema.FiniteFromString }).pipe(Schema.encodeKeys({ n: "wire_n" }))
const rows = [{ id: 'Café; "north"\r\n🚌', n: 7 }, { id: "", n: 0 }]

it.effect("closes a file sink before publishing without using a real disk", () => Effect.gen(function*() {
  const events: string[] = []
  const save = Sink.unwrap(Effect.acquireRelease(
    Effect.sync(() => {
      events.push("open")
      return Sink.forEach((bytes: Uint8Array) => Effect.sync(() => { events.push(new TextDecoder().decode(bytes)) }))
    }),
    () => Effect.sync(() => { events.push("close") }),
  ))
  const writer = Layer.succeed(FileWriter, {
    publish: (target, stage) => stage({ path: "temporary", sink: save }).pipe(
      Effect.tap(() => Effect.sync(() => { events.push(target.path) })),
    ),
  })
  const raw = FileWriter.sink({ path: "raw", mode: "create" })
  const encoded = Destination.jsonl("encoded", { schema })
  yield* Effect.all([
    Stream.run(Stream.make("abc").pipe(Stream.encodeText), raw),
    Stream.run(Stream.succeed({ id: "x", n: 2 }), encoded),
  ]).pipe(Effect.provide(writer))
  expect(events).toEqual(["open", "abc", "close", "raw", "open", '{"id":"x","wire_n":"2"}\n', "close", "encoded"])
}))

const temp = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "foldy-write-" })
  return { fs, dir, file: join(dir, "out") }
})

layer(Layer.merge(Frame.local, NodeFiles.layer))("Destination", it => {
  it.effect("round-trips CSV and JSONL through a codec including renamed fields", () => Effect.gen(function*() {
    const { fs, dir, file } = yield* temp
    const csv = Destination.csv(file, { schema, columns: ["wire_n", "id"], delimiter: ";" })
    const jsonl = Destination.jsonl(join(dir, "rows.jsonl"), { schema })
    const write = Frame.fromRows(rows).pipe(Frame.run(csv))
    expect(yield* fs.readDirectory(dir)).toEqual([])
    yield* write
    expect(yield* fs.readFileString(file)).toEqual('wire_n;id\n7;"Café; ""north""\r\n🚌"\n0;\n')
    expect((yield* fs.stat(file)).mode & 0o777).toBe(0o600 & ~process.umask())
    const source = Source.csv(file, { schema, delimiter: ";" })
    expect(yield* source.pipe(Frame.collect)).toEqual(rows)
    yield* Frame.run(source, jsonl)
    const saved = Source.jsonl(join(dir, "rows.jsonl"), { schema })
    expect(yield* saved.pipe(Frame.collect)).toEqual(rows)
    expect(yield* Effect.flip(write)).toMatchObject({ _tag: "TargetExists", path: file })
    expect((yield* fs.readDirectory(dir)).sort()).toEqual(["out", "rows.jsonl"])
  }))

  it.effect("empty input creates empty JSONL and a CSV with a header", () => Effect.gen(function*() {
    const { fs, file } = yield* temp
    yield* Stream.run(Stream.empty, Destination.jsonl(file, { schema }))
    expect(yield* fs.readFileString(file)).toBe("")
    yield* Stream.run(Stream.empty, Destination.csv(file, { schema, columns: ["id", "wire_n"], mode: "replace" }))
    expect(yield* fs.readFileString(file)).toBe("id,wire_n\n")
  }))

  it.effect("replacing the same file publishes selected rows in order", () => Effect.gen(function*() {
    const { fs, file } = yield* temp
    const long = { id: "é".repeat(75_000), n: 8 }
    yield* Stream.run(Stream.make(long, ...rows), Destination.jsonl(file, { schema }))
    yield* Source.jsonl(file, { schema }).pipe(
      Rows.where($ => $.n.gt(2)),
      Frame.run(Destination.jsonl(file, { schema, mode: "replace" })),
    )
    expect(yield* Source.jsonl(file, { schema }).pipe(Frame.collect)).toEqual([long, rows[0]])
    expect((yield* fs.readFileString(file)).endsWith("\n")).toBe(true)
  }))

  it.effect("two concurrent creates cannot overwrite each other", () => Effect.gen(function*() {
    const { fs, dir, file } = yield* temp
    const sink = Destination.jsonl(file, { schema })
    const results = yield* Effect.forEach(rows, row => Stream.run(Stream.succeed(row), sink).pipe(Effect.result), {
      concurrency: "unbounded",
    })
    expect(results.filter(result => result._tag === "Success")).toHaveLength(1)
    expect(results.find(result => result._tag === "Failure")?.failure).toMatchObject({ _tag: "TargetExists", path: file })
    expect(yield* Frame.collect(Source.jsonl(file, { schema }))).toEqual([rows[results.findIndex(r => r._tag === "Success")]])
    expect(yield* fs.readDirectory(dir)).toEqual(["out"])
  }))

  it.effect("a late failure preserves the original error and leaves no partial output", () => Effect.gen(function*() {
    const { fs, dir, file } = yield* temp
    yield* fs.writeFileString(file, "previous")
    const first = Stream.succeed({ id: "x".repeat(70_000), n: 4 })
    const interrupted = { _tag: "InputUnavailable" } as const
    const sink = Destination.jsonl(file, { schema, mode: "replace" })
    expect(yield* Stream.run(Stream.concat(first, Stream.fail(interrupted)), sink).pipe(Effect.flip)).toBe(interrupted)
    const invalid = Stream.concat(first, Stream.succeed({ id: "x", n: Infinity }))
    const error = yield* Stream.run(invalid, sink).pipe(Effect.flip)
    expect(error).toMatchObject({ _tag: "RecordError", reason: "schema", address: { file, record: 2 } })
    expect(error._tag === "RecordError" && error.cause).toBeInstanceOf(Schema.SchemaError)
    expect(yield* fs.readFileString(file)).toBe("previous")
    expect(yield* fs.readDirectory(dir)).toEqual(["out"])
  }))

  it.effect("cancellation removes the temporary copy and preserves the old file", () => Effect.gen(function*() {
    const { fs, dir, file } = yield* temp
    yield* fs.writeFileString(file, "previous")
    const reached = yield* Deferred.make<void>()
    const source = Stream.succeed({ id: "x".repeat(70_000), n: 4 }).pipe(
      Stream.concat(Stream.fromEffectDrain(Deferred.succeed(reached, undefined).pipe(Effect.andThen(Effect.never)))),
    )
    const fiber = yield* Frame.fromStream(source, { schema: Schema.Struct({ id: Schema.String, n: Schema.Number }) }).pipe(
      Frame.run(Destination.jsonl(file, { schema, mode: "replace" })), Effect.forkScoped,
    )
    yield* Deferred.await(reached)
    expect((yield* fs.readDirectory(dir)).length).toBe(2)
    expect(yield* fs.readFileString(file)).toBe("previous")
    yield* Fiber.interrupt(fiber)
    expect(Exit.hasInterrupts(yield* Fiber.await(fiber))).toBe(true)
    expect(yield* fs.readFileString(file)).toBe("previous")
    expect(yield* fs.readDirectory(dir)).toEqual(["out"])
  }))

  it.effect("reports explicit option, encoding and file system errors", () => Effect.gen(function*() {
    const { fs, file, dir } = yield* temp
    const input = Frame.fromRows(rows)
    for (const sink of [
      Destination.csv(file, { schema, columns: ["id", "id"] }),
      Destination.csv(file, { schema, columns: ["id", "wire_n"], delimiter: '"' }),
      Destination.jsonl("bad\0path", { schema }),
      Destination.jsonl("https://example.invalid/path", { schema }),
    ]) {
      expect(yield* Frame.run(input, sink).pipe(Effect.flip)).toMatchObject({ _tag: "InvalidPlan" })
    }
    const missing = Destination.jsonl(join(file, "missing"), { schema })
    expect(yield* Frame.run(input, missing).pipe(Effect.flip)).toMatchObject({ _tag: "WriteError", operation: "stage" })
    const fields = Destination.csv(file, { schema, columns: ["id"] })
    expect(yield* Frame.run(input, fields).pipe(Effect.flip)).toMatchObject({
      _tag: "RecordError", reason: "shape", address: { file, record: 2 },
    })
    const nonJson = Destination.jsonl(file, { schema: Schema.Struct({ id: Schema.BigInt }) })
    expect(yield* Frame.run(Frame.fromRows([{ id: 11n }]), nonJson).pipe(Effect.flip)).toMatchObject({
      _tag: "RecordError", reason: "shape", address: { file, record: 1 },
    })
    expect(yield* fs.readDirectory(dir)).toEqual([])
  }))
})
