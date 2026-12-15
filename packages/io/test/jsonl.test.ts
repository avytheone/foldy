import { promises as fs } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { Context, Effect, type FileSystem, Layer, Option, Schema, Stream } from "effect"
import { Agg, Columns, type Executor, Frame, Rows } from "@foldy/frame"
import { NodeFiles } from "@foldy/io/node"
import { RecordError, Source, SourceError } from "@foldy/io"

const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
const run = <A, E>(effect: Effect.Effect<A, E, Executor | FileSystem.FileSystem>) =>
  Effect.runPromise(effect.pipe(Effect.provide(live)))
const failure = (effect: Effect.Effect<unknown, unknown, Executor | FileSystem.FileSystem>) => run(Effect.flip(effect))
const Row = Schema.Struct({ id: Schema.String, n: Schema.NullOr(Schema.Finite) })
let dir: string
let serial = 0
async function file(content: string | Uint8Array) {
  const path = join(dir, `${++serial}.jsonl`)
  await fs.writeFile(path, content)
  return path
}
beforeAll(async () => { dir = await fs.mkdtemp(join(tmpdir(), "frame-jsonl-")) })
afterAll(async () => { await fs.rm(dir, { recursive: true, force: true }) })

describe("Source.jsonl", () => {
  it("reads UTF-8, CRLF and the final record without LF; matches local rows", async () => {
    const rows = [{ id: "Café 🚌", n: 0 }, { id: "A", n: 7 }, { id: "B", n: null }, { id: "A", n: 9 }]
    const path = await file(rows.map(row => JSON.stringify(row)).join("\r\n"))
    const input = Source.jsonl(path, { schema: Row })
    expect(await run(Frame.collect(input))).toEqual(rows)
    const report = <E, R>(input: Frame<typeof Row.Type, E, R>) => input.pipe(
      Frame.requireValues("n"), Frame.groupBy($ => ({ id: $.id })),
      Frame.summarize($ => ({ sum: Agg.sum($.n), count: Agg.count() })), Rows.orderBy($ => [$.id.asc()]),
    )
    expect(await run(Frame.collect(report(input)))).toEqual(await run(Frame.collect(report(Frame.fromRows(rows)))))
    const newline = Source.jsonl(await file('{"id":"z","n":1}\n'), { schema: Row })
    expect(await run(Frame.collect(newline))).toEqual([{ id: "z", n: 1 }])
  })

  it("constructs, checks and explains without opening a file or requiring decoding services", async () => {
    class Scale extends Context.Service<Scale, number>()("io/test/Scale") { }
    let decoded = 0
    const schema = Schema.Struct({
      n: Schema.NumberFromString.pipe(Schema.middlewareDecoding(decode => Effect.gen(function*() {
        decoded++
        const n = yield* decode
        const scale = yield* Scale
        return Option.map(n, n => n * scale)
      })))
    }).pipe(Schema.encodeKeys({ n: "wire_n" }))
    const path = join(dir, "initially-missing.jsonl")
    const input = Source.jsonl(path, { schema })
    await run(Frame.check(input))
    const view = Frame.explain(input)
    expect(view.nodes.find(node => node.id === view.root)?.fields).toEqual(["n"])
    expect(decoded).toBe(0)
    // Even without a decoding service or a real file, an empty output need not subscribe.
    expect(await run(Frame.preview(input, { rows: 0 }).pipe(Effect.provideService(Scale, 2)))).toEqual([])
    expect(await run(Frame.collect(input.pipe(Frame.limit(0))).pipe(Effect.provideService(Scale, 2)))).toEqual([])
    expect(decoded).toBe(0)
    await fs.writeFile(path, '{"wire_n":"7"}\n')
    expect(await run(Frame.collect(input).pipe(Effect.provideService(Scale, 3)))).toEqual([{ n: 21 }])
    expect(decoded).toBe(1) // Not decoded twice by the Frame adapter boundary.
    expect(await run(Frame.collect(input).pipe(Effect.provideService(Scale, 4)))).toEqual([{ n: 28 }])
    expect(decoded).toBe(2)
  })

  it("keeps null, missing optional fields, zero, false and empty strings distinct", async () => {
    const schema = Schema.Struct({ n: Schema.NullOr(Schema.Number), note: Schema.optionalKey(Schema.String), flag: Schema.Boolean, text: Schema.String })
    const path = await file('{"n":null,"flag":false,"text":""}\n{"n":0,"flag":true,"text":"x","note":""}\n')
    const input = Source.jsonl(path, { schema, missingField: "reject" })
    const rows = await run(Frame.collect(input))
    expect(rows).toEqual([{ n: null, flag: false, text: "" }, { n: 0, flag: true, text: "x", note: "" }])
    expect(Object.hasOwn(rows[0]!, "note")).toBe(false)
    expect(await run(Frame.collect(input.pipe(Frame.requireValues("n"))))).toEqual([rows[1]])
    const absent = Source.jsonl(await file('{"flag":false,"text":""}'), { schema })
    const error = await failure(Frame.collect(absent))
    expect(error).toMatchObject({ _tag: "RecordError", reason: "schema", address: { record: 1 } })
    expect((error as RecordError).cause).toBeInstanceOf(Schema.SchemaError)
  })

  it("decodes exact large integers from JSON strings, not rounded JSON numbers", async () => {
    const path = await file('{"id":"9007199254740993"}\n')
    const input = Source.jsonl(path, { schema: Schema.Struct({ id: Schema.BigIntFromString }) })
    expect(await run(Frame.collect(input))).toEqual([{ id: 9007199254740993n }])
    const numeric = await file('{"id":9007199254740993}')
    expect(await failure(Frame.collect(Source.jsonl(numeric, { schema: Schema.Struct({ id: Schema.BigIntFromString }) })))).toMatchObject({
      _tag: "RecordError", reason: "schema", address: { file: numeric, record: 1 },
    })
  })

  it("decodes whole consumed records before filters and projections", async () => {
    const path = await file('{"id":"discarded"}\n')
    const input = Source.jsonl(path, { schema: Row })
    for (const query of [input.pipe(Rows.where($ => $.id.eq("keep"))), input.pipe(Columns.select($ => ({ id: $.id })))]) {
      expect(await failure(Frame.collect(query))).toMatchObject({
        _tag: "RecordError", reason: "schema", address: { file: path, record: 1 },
      })
    }
  })

  it("does not parse or decode unrequested records, including a bad tail in the same byte chunk", async () => {
    for (const tail of ['{"id":"b"}', 'not-json', '{"id":"' + 'x'.repeat(200) + '","n":2}']) {
      const path = await file('{"id":"a","n":1}\n' + tail)
      const input = Source.jsonl(path, { schema: Row, maxRecordBytes: 64 })
      for (const read of [Frame.preview(input, { rows: 1 }), Frame.collect(input.pipe(Frame.limit(1))),
      Stream.runCollect(Frame.stream(input).pipe(Stream.take(1)))]) {
        expect(await run(read)).toEqual([{ id: "a", n: 1 }])
      }
      const seen: object[] = []
      const error = await failure(Stream.runForEach(Frame.stream(input), row => Effect.sync(() => { seen.push(row) })))
      expect(error).toMatchObject({ _tag: "RecordError", address: { file: path, record: 2 } })
      expect(seen).toEqual([{ id: "a", n: 1 }])
      expect(await failure(Frame.collect(input))).toBeInstanceOf(RecordError)
    }
  })

  it.each([
    ['\n', "syntax"], [' \r\n', "syntax"], ['{"id":', "syntax"],
    ['null', "shape"], ['[]', "shape"], ['1', "shape"], ['true', "shape"], ['"text"', "shape"],
    ['\uFEFF{"id":"a","n":1}', "syntax"],
  ])("rejects invalid JSONL %j (%s)", async (content, reason) => {
    const path = await file(content)
    expect(await failure(Frame.collect(Source.jsonl(path, { schema: Row })))).toMatchObject({
      _tag: "RecordError", reason, address: { file: path, record: 1 },
    })
  })

  it("treats a blank middle line as an error, not as a silently skipped record", async () => {
    const path = await file('{"id":"a","n":1}\n\n{"id":"b","n":2}\n')
    expect(await failure(Frame.collect(Source.jsonl(path, { schema: Row })))).toMatchObject({
      _tag: "RecordError", reason: "syntax", address: { file: path, record: 2 },
    })
  })

  it("rejects malformed and truncated UTF-8, but reads multi-byte characters split across chunks", async () => {
    for (const bytes of [Buffer.from([0x7b, 0xc3, 0x28, 0x7d]), Buffer.from([0xf0, 0x9f])]) {
      const path = await file(bytes)
      expect(await failure(Frame.collect(Source.jsonl(path, { schema: Row })))).toMatchObject({
        _tag: "RecordError", reason: "encoding", address: { file: path, record: 1 },
      })
    }
    const id = 'x'.repeat(65536 - Buffer.byteLength('{"id":"') - 1) + '🚌' + 'y'.repeat(70000)
    const path = await file(JSON.stringify({ id, n: 1 }) + '\r\n' + JSON.stringify({ id: "next", n: 2 }))
    expect(await run(Frame.collect(Source.jsonl(path, { schema: Row })))).toEqual([{ id, n: 1 }, { id: "next", n: 2 }])
  })

  it("enforces a byte limit at the exact boundary, on terminated and unterminated records", async () => {
    const row = { id: "Café 🚌", n: 7 }
    const json = JSON.stringify(row)
    const bytes = Buffer.byteLength(json)
    for (const ending of ["", "\n"]) {
      const path = await file(json + ending)
      expect(await run(Frame.collect(Source.jsonl(path, { schema: Row, maxRecordBytes: bytes })))).toEqual([row])
      expect(await failure(Frame.collect(Source.jsonl(path, { schema: Row, maxRecordBytes: bytes - 1 })))).toMatchObject({
        _tag: "RecordError", reason: "size", address: { file: path, record: 1 },
      })
    }
    const path = await file('{"id":"' + "a".repeat(1024 * 1024) + '","n":0}')
    expect(await failure(Frame.collect(Source.jsonl(path, { schema: Row })))).toMatchObject({ _tag: "RecordError", reason: "size" })
  })

  it("reopens on each execution and never shares cursor state between concurrent reads", async () => {
    const path = await file('{"id":"a","n":1}\n{"id":"b","n":2}\n')
    const input = Source.jsonl(path, { schema: Row })
    const read = Frame.collect(input)
    const [a, b] = await Promise.all([run(read), run(read)])
    expect(a).toEqual([{ id: "a", n: 1 }, { id: "b", n: 2 }])
    expect(b).toEqual(a)
    await fs.writeFile(path, '{"id":"changed","n":3}')
    expect(await run(read)).toEqual([{ id: "changed", n: 3 }])
    expect(await run(Effect.scoped(Effect.gen(function*() {
      const snapshot = yield* Frame.materialize(input)
      yield* Effect.promise(() => fs.writeFile(path, '{"id":"later","n":4}'))
      return yield* Frame.collect(snapshot)
    })))).toEqual([{ id: "changed", n: 3 }])
  })

  it("retains decoded columns on empty files for left join and summaries", async () => {
    const right = Source.jsonl(await file(""), { schema: Schema.Struct({ id: Schema.String, label: Schema.String }) })
    expect(await run(Frame.collect(right))).toEqual([])
    const query = Frame.fromRows([{ id: "a" }]).pipe(Frame.join(right, { on: ["id"], how: "left", cardinality: "many-to-one" }))
    await run(Frame.check(query))
    expect(await run(Frame.collect(query))).toEqual([{ id: "a", label: null }])
    expect(await run(Frame.collect(right.pipe(Frame.summarize(() => ({ rows: Agg.count() })))))).toEqual([{ rows: 0 }])
  })

  it("reports open errors as typed SourceError with the original cause", async () => {
    const path = join(dir, "missing.jsonl")
    const error = await failure(Frame.collect(Source.jsonl(path, { schema: Row })))
    expect(error).toBeInstanceOf(SourceError)
    expect(error).toMatchObject({ file: path, operation: "open", cause: { code: "ENOENT" } })
  })

  it("rejects invalid reader options on consumption without silently coercing them", async () => {
    for (const path of ["", "https://example.invalid/a.jsonl", "file:///a.jsonl", "bad\0name", "\uD800"]) {
      expect(await failure(Frame.collect(Source.jsonl(path, { schema: Row })))).toMatchObject({ _tag: "SourceError", operation: "options" })
    }
    for (const maxRecordBytes of [0, -1, NaN, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(await failure(Frame.collect(Source.jsonl("missing.jsonl", { schema: Row, maxRecordBytes })))).toMatchObject({ _tag: "SourceError", operation: "options" })
    }
    const input = Source.jsonl("missing.jsonl", { schema: Row, missingField: "null" as "reject" })
    expect(await failure(Frame.collect(input))).toMatchObject({ _tag: "SourceError", operation: "options" })
  })
})
