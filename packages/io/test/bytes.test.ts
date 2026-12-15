import { expect, layer } from "@effect/vitest"
import { Context, Effect, FileSystem, Layer, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { type ByteSource, Destination, Source } from "@foldy/io"

const utf8 = new TextEncoder()
const values = [{ id: "café 🚌", n: 9 }, { id: "two", n: 2 }]
class Feed extends Context.Service<Feed, { readonly message: string }>()("test/bytes/Feed") { }

for (const format of ["jsonl", "csv"] as const) {
  const csv = format === "csv"
  const schema = Schema.Struct({ id: Schema.String, n: csv ? Schema.FiniteFromString : Schema.Finite })
  const data = csv ? '\uFEFFid,n\r\n"café 🚌",9\r\ntwo,2' : values.map(row => JSON.stringify(row)).join("\r\n")

  layer(Frame.local)(`${format} from an arbitrary byte stream`, it => {
    it.effect("validates the stream description on read", () => Effect.gen(function*() {
      for (const invalid of [null, {}, { name: "", bytes: Stream.empty }, { name: "broken", bytes: [] }]) {
        const source = Source[format](invalid as ByteSource, { schema })
        yield* Frame.check(source)
        expect(yield* source.pipe(Frame.collect, Effect.flip)).toMatchObject({ _tag: "SourceError", operation: "options" })
      }
    }))

    it.effect("handles chunk boundaries, empty chunks and buffer reuse", () => Effect.gen(function*() {
      const encoded = utf8.encode(data)
      const bytes = Stream.suspend(() => {
        const reusable = new Uint8Array(1)
        return Stream.fromIterable(encoded).pipe(Stream.mapEffect(byte => Effect.sync(() => {
          reusable[0] = byte
          return reusable
        })), Stream.intersperse(new Uint8Array()))
      })
      const query = Source[format]({ name: "fixture", bytes }, { schema })
      expect(yield* Effect.all([Frame.collect(query), Frame.collect(query)], { concurrency: "unbounded" })).toEqual([values, values])
    }))

    it.effect("a single plan can switch file layers without changing the query", () => Effect.gen(function*() {
      const read = Source[format]("data.txt", { schema }).pipe(Frame.collect)
      const from = (text: string) => FileSystem.layerNoop({ stream: () => Stream.succeed(utf8.encode(text)) })
      const result = yield* Effect.all([
        read.pipe(Effect.provide(from(data))),
        read.pipe(Effect.provide(from(data.replace("two", "more")))),
      ], { concurrency: "unbounded" })
      expect(result).toEqual([values, [values[0], { id: "more", n: 2 }]])
    }))

    it.effect("preserves stream errors and services and skips decoding an incomplete record on failure", () => Effect.gen(function*() {
      const fault = { _tag: "NetworkError" } as const
      const bytes = Stream.fromEffect(Feed.useSync(({ message }) => utf8.encode(message))).pipe(
        Stream.concat(Stream.fail(fault)),
      )
      const query = Source[format]({ name: "wire", bytes }, { schema })
      yield* Frame.check(query)
      const feed = Layer.succeed(Feed, { message: data })
      const seen: object[] = []
      const failure = yield* Frame.stream(query).pipe(
        Stream.runForEach(row => Effect.sync(() => { seen.push(row) })), Effect.provide(feed), Effect.flip,
      )
      expect(seen).toEqual(values.slice(0, 1))
      expect(failure).toBe(fault)
    }))

    it.effect("format errors identify the stream and preview skips the tail", () => Effect.gen(function*() {
      const bytes = Stream.succeed(utf8.encode(data + '\n"'))
      const query = Source[format]({ name: "test://batch/1", bytes }, { schema })
      expect(yield* query.pipe(Frame.preview({ rows: 2 }))).toEqual(values)
      expect(yield* query.pipe(Frame.collect, Effect.flip)).toMatchObject({
        _tag: "RecordError", reason: "syntax", address: { file: "test://batch/1", record: csv ? 4 : 3 },
      })
    }))
  })
}

layer(Frame.local)("Byte sinks without a file system", it => {
  const schema = Schema.Struct({ id: Schema.String, n: Schema.FiniteFromString })
    .pipe(Schema.encodeKeys({ id: "\uFEFFid" }))
  const target = { name: "response", sink: Sink.collect<Uint8Array>() }

  it.effect("encodes bytes, returns the sink output and preserves U+FEFF in the first CSV header", () => Effect.gen(function*() {
    const plan = Frame.fromRows(values)
    const csv = Destination.csv(target, { schema, columns: ["\uFEFFid", "n"] })
    const bytes = Stream.fromIterable(yield* Frame.run(plan, csv))
    expect(yield* bytes.pipe(Stream.decodeText(), Stream.mkString)).toBe('"\uFEFFid",n\ncafé 🚌,9\ntwo,2\n')
    const source = Source.csv({ name: "input", bytes }, { schema })
    const jsonl = yield* source.pipe(Frame.run(Destination.jsonl(target, { schema })))
    expect(yield* Source.jsonl({ name: "result", bytes: Stream.fromIterable(jsonl) }, { schema }).pipe(Frame.collect))
      .toEqual(values)
  }))

  it.effect("closes the source on transport failure and preserves the cause", () => Effect.gen(function*() {
    let closed = 0
    const fault = { _tag: "Unavailable" } as const
    const sink = Sink.forEach<Uint8Array, never, typeof fault, Feed>(() => Feed.use(() => Effect.fail(fault)))
    const source = Stream.unwrap(Effect.acquireRelease(Effect.succeed(
      Stream.succeed({ id: "x".repeat(75_000), n: 1 }).pipe(Stream.concat(Stream.die("unexpected pull"))),
    ), () => Effect.sync(() => { closed++ })))
    const write = Destination.jsonl({ name: "target", sink }, { schema })
    const result = yield* Stream.run(source, write).pipe(Effect.provideService(Feed, { message: "no" }), Effect.flip)
    expect(result).toBe(fault)
    expect(closed).toBe(1)
  }))

  it.effect("option and encoding errors identify the right sink", () => Effect.gen(function*() {
    const plan = Frame.fromRows([{ id: "x", n: Infinity }])
    expect(yield* plan.pipe(Frame.run(Destination.jsonl(target, { schema })), Effect.flip)).toMatchObject({
      _tag: "RecordError", reason: "schema", address: { file: "response", record: 1 },
    })
    const bad = Destination.jsonl({ name: "", sink: Sink.drain }, { schema })
    expect(yield* plan.pipe(Frame.run(bad), Effect.flip)).toMatchObject({ _tag: "InvalidPlan" })
    const nonFinite = Destination.jsonl(target, { schema: Schema.Struct({ id: Schema.String, n: Schema.Number }) })
    expect(yield* plan.pipe(Frame.run(nonFinite), Effect.flip)).toMatchObject({ _tag: "RecordError", reason: "shape" })
  }))
})
