import { promises as fs } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { Context, Effect, type FileSystem, Layer, Option, Schema, Stream } from "effect"
import { Agg, Columns, type Executor, Frame, Rows } from "@foldy/frame"
import { NodeFiles } from "@foldy/io/node"
import { RecordError, Source, SourceError } from "@foldy/io"

const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
const run = <A, E>(effect: Effect.Effect<A, E, Executor | FileSystem.FileSystem>) =>
  Effect.runPromise(effect.pipe(Effect.provide(live)))
const failure = (effect: Effect.Effect<unknown, unknown, Executor | FileSystem.FileSystem>) => run(Effect.flip(effect))
const Row = Schema.Struct({ id: Schema.String, n: Schema.FiniteFromString })
let dir: string
let serial = 0
async function file(content: string | Uint8Array) {
  const path = join(dir, `${++serial}.csv`)
  await fs.writeFile(path, content)
  return path
}
beforeAll(async () => { dir = await fs.mkdtemp(join(tmpdir(), "frame-csv-")) })
afterAll(async () => { await fs.rm(dir, { recursive: true, force: true }) })

describe("Source.csv", () => {
  it("reads headers, UTF-8 BOM, CRLF, escaping and embedded newlines without changing text", async () => {
    const path = await file('\uFEFFid,n,comment\r\n"Café, 🚌",7,"said ""yes"""\r\nB,0,"line 1\r\nline 2"\r\nC,-1, last ')
    const input = Source.csv(path, { schema: Schema.Struct({ ...Row.fields, comment: Schema.String }) })
    expect(await run(Frame.collect(input))).toEqual([
      { id: "Café, 🚌", n: 7, comment: 'said "yes"' },
      { id: "B", n: 0, comment: "line 1\r\nline 2" },
      { id: "C", n: -1, comment: " last " },
    ])
  })

  it("matches Frame.local queries, concat and distinct; caps output rather than the input", async () => {
    const values = [{ id: "B", n: 2 }, { id: "A", n: 7 }, { id: "B", n: 2 }, { id: "A", n: 9 }]
    const input = Source.csv(await file("id,n\n" + values.map(({ id, n }) => `${id},${n}`).join("\n")), { schema: Row })
    const report = <E, R>(input: Frame<typeof Row.Type, E, R>) => Frame.concat(input, input).pipe(
      Frame.distinct(), Frame.groupBy($ => ({ id: $.id })),
      Frame.summarize($ => ({ sum: Agg.sum($.n), count: Agg.count() })), Rows.orderBy($ => [$.id.asc()]),
    )
    expect(await run(Frame.collect(report(input)))).toEqual(await run(Frame.collect(report(Frame.fromRows(values)))))
    expect(await run(Frame.preview(input.pipe(Rows.where($ => $.n.gt(5))), { rows: 1 }))).toEqual([values[1]])
    expect(await failure(Frame.collect(input, { maxRows: 3 }))).toMatchObject({ _tag: "OutputLimitExceeded" })
  })

  it("has no type inference, whitespace trimming, null guessing or empty-line skipping", async () => {
    const schema = Schema.Struct({ value: Schema.String })
    const path = await file('value\n001\nfalse\nnull\n\n""\n  spaced  \n')
    expect(await run(Frame.collect(Source.csv(path, { schema })))).toEqual(
      ["001", "false", "null", "", "", "  spaced  "].map(value => ({ value })),
    )
    const input = Source.csv(await file("n\n7"), { schema: Schema.Struct({ n: Schema.Number }) })
    expect(await failure(Frame.collect(input))).toMatchObject({ _tag: "RecordError", reason: "schema" })
    expect(await run(Frame.collect(Source.csv(await file("id,n\n,0"), { schema: Row })))).toEqual([{ id: "", n: 0 }])
    const exact = Source.csv(await file("n\n9007199254740993"), { schema: Schema.Struct({ n: Schema.BigIntFromString }) })
    expect(await run(Frame.collect(exact))).toEqual([{ n: 9007199254740993n }])
  })

  it("accepts an explicit delimiter, quoted headers and prototype property names safely", async () => {
    for (const delimiter of [";", "\t", "|"]) {
      const input = Source.csv(await file(`"id"${delimiter}"n"\n"a${delimiter}b"${delimiter}4\n`), { schema: Row, delimiter, header: true })
      expect(await run(Frame.collect(input))).toEqual([{ id: `a${delimiter}b`, n: 4 }])
    }
    const schema = Schema.Struct({ ["__proto__"]: Schema.String, constructor: Schema.String, toString: Schema.String })
    const input = Source.csv(await file('__proto__,constructor,toString\nsafe,type,label'), { schema })
    const [row] = await run(Frame.collect(input))
    expect(row).toEqual({ ["__proto__"]: "safe", constructor: "type", toString: "label" })
    expect(Object.getPrototypeOf(row)).toBe(Object.prototype)
    expect(Object.hasOwn(row!, "__proto__")).toBe(true)
  })

  it("checks without file IO or services and decodes renamed fields exactly once per read", async () => {
    class Scale extends Context.Service<Scale, number>()("io/csv/Scale") { }
    let decoded = 0
    const schema = Schema.Struct({
      n: Schema.NumberFromString.pipe(Schema.middlewareDecoding(decode => Effect.gen(function*() {
        const n = yield* decode
        const scale = yield* Scale
        decoded++
        return Option.map(n, n => n * scale)
      })))
    }).pipe(Schema.encodeKeys({ n: "raw_n" }))
    const path = join(dir, "lazy.csv")
    const input = Source.csv(path, { schema })
    await run(Frame.check(input))
    const view = Frame.explain(input)
    expect(view.nodes.find(node => node.id === view.root)?.fields).toEqual(["n"])
    expect(await run(Frame.preview(input, { rows: 0 }).pipe(Effect.provideService(Scale, 2)))).toEqual([])
    expect(await run(Frame.collect(input.pipe(Frame.limit(0))).pipe(Effect.provideService(Scale, 2)))).toEqual([])
    expect(decoded).toBe(0)
    await fs.writeFile(path, "raw_n\n7")
    expect(await run(Frame.collect(input).pipe(Effect.provideService(Scale, 3)))).toEqual([{ n: 21 }])
    expect(decoded).toBe(1)
    await fs.writeFile(path, "raw_n\n5")
    expect(await run(Frame.collect(input).pipe(Effect.provideService(Scale, 4)))).toEqual([{ n: 20 }])
    expect(decoded).toBe(2)
  })

  it("uses logical record numbers including the header, with the starting physical line", async () => {
    const path = await file('id,n\r\n"first\r\nsecond\nthird",7\r\nB,bad\r\n')
    const error = await failure(Frame.collect(Source.csv(path, { schema: Row })))
    expect(error).toBeInstanceOf(RecordError)
    expect(error).toMatchObject({ reason: "schema", address: { file: path, record: 3, line: 5 } })
    expect((error as RecordError).cause).toBeInstanceOf(Schema.SchemaError)
  })

  it("does not hide missing schema fields or bad cells through filtering or projection", async () => {
    for (const content of ["id\ndiscarded", "id,n\ndiscarded,bad"]) {
      const path = await file(content)
      const input = Source.csv(path, { schema: Row })
      for (const query of [input.pipe(Columns.select($ => ({ id: $.id }))), input.pipe(Rows.where($ => $.id.eq("keep")))]) {
        expect(await failure(Frame.collect(query))).toMatchObject({
          _tag: "RecordError", reason: "schema", address: { file: path, record: 2, line: 2 },
        })
      }
    }
  })

  it.each([
    ["id,id\na,b", 1], ["id,\na,b", 1], ['"",n\na,1', 1], ["\n", 1],
    ["id,n\na", 2], ["id,n\na,1,extra", 2], ["id,n\n\n", 2],
  ])("rejects ambiguous headers and mismatched widths: %j", async (content, record) => {
    const path = await file(content)
    expect(await failure(Frame.collect(Source.csv(path, { schema: Row })))).toMatchObject({
      _tag: "RecordError", reason: "shape", address: { file: path, record },
    })
  })

  it.each(['a"b,1', '"a"b,1', '"a" ,1', '"unterminated,1', 'a,1\r', 'a,1\rb,2'])(
    "rejects malformed CSV instead of guessing quote/record rules: %j", async content => {
      const path = await file("id,n\n" + content)
      expect(await failure(Frame.collect(Source.csv(path, { schema: Row })))).toMatchObject({
        _tag: "RecordError", reason: "syntax", address: { file: path, record: 2, line: 2 },
      })
    },
  )

  it("does not parse the tail in the same chunk after take, preview or limit", async () => {
    for (const tail of ['"bad"after,2', 'b,bad', 'too,few,or,many', '"unclosed', 'x'.repeat(100) + ',2']) {
      const path = await file("id,n\na,1\n" + tail)
      const input = Source.csv(path, { schema: Row, maxRecordBytes: 64 })
      for (const read of [Frame.preview(input, { rows: 1 }), Frame.collect(input.pipe(Frame.limit(1))),
      Stream.runCollect(Frame.stream(input).pipe(Stream.take(1)))]) {
        expect(await run(read)).toEqual([{ id: "a", n: 1 }])
      }
      const seen: object[] = []
      expect(await failure(Stream.runForEach(Frame.stream(input), row => Effect.sync(() => { seen.push(row) })))).toMatchObject({
        _tag: "RecordError", address: { file: path, record: 3, line: 3 },
      })
      expect(seen).toEqual([{ id: "a", n: 1 }])
      expect(await failure(Frame.collect(input))).toBeInstanceOf(RecordError)
    }
  })

  it("keeps schema columns on empty/header-only files and does not invent rows at a final LF", async () => {
    for (const content of ["", "\uFEFF", "id,n", "id,n\n", "id,n\r\n"]) {
      const input = Source.csv(await file(content), { schema: Row })
      expect(await run(Frame.collect(input))).toEqual([])
      expect(await run(Frame.collect(Frame.fromRows([{ id: "a" }]).pipe(
        Frame.join(input, { on: ["id"], how: "left", cardinality: "many-to-one" }),
      )))).toEqual([{ id: "a", n: null }])
    }
  })

  it("limits raw record bytes, including quotes, delimiters and embedded LF (and the header)", async () => {
    const body = '"Café\n🚌",7'
    const n = Buffer.byteLength(body)
    for (const ending of ["", "\n"]) {
      const path = await file("id,n\n" + body + ending)
      expect(await run(Frame.collect(Source.csv(path, { schema: Row, maxRecordBytes: n })))).toEqual([{ id: "Café\n🚌", n: 7 }])
      expect(await failure(Frame.collect(Source.csv(path, { schema: Row, maxRecordBytes: n - 1 })))).toMatchObject({
        _tag: "RecordError", reason: "size", address: { file: path, record: 2, line: 2 },
      })
    }
    const path = await file("very-long-header,n\na,1")
    expect(await failure(Frame.collect(Source.csv(path, { schema: Row, maxRecordBytes: 4 })))).toMatchObject({
      _tag: "RecordError", reason: "size", address: { file: path, record: 1, line: 1 },
    })
    const large = await file('id,n\n"' + 'x'.repeat(1024 * 1024) + '",7')
    expect(await failure(Frame.collect(Source.csv(large, { schema: Row })))).toMatchObject({ _tag: "RecordError", reason: "size" })
  })

  it("reads a quoted Unicode value across the file reader's 64 KiB boundary", async () => {
    const id = "x".repeat(65536 - Buffer.byteLength('id,n\n"') - 1) + '🚌,\r\n"north"'
    const path = await file('id,n\n"' + id.replaceAll('"', '""') + '",7\r\nb,2')
    expect(await run(Frame.collect(Source.csv(path, { schema: Row })))).toEqual([{ id, n: 7 }, { id: "b", n: 2 }])
  })

  it("rejects invalid UTF-8 rather than substituting replacement characters", async () => {
    for (const bytes of [Buffer.from([0xc3, 0x28]), Buffer.from([0xf0, 0x9f])]) {
      const path = await file(Buffer.concat([Buffer.from("id,n\na,"), bytes]))
      expect(await failure(Frame.collect(Source.csv(path, { schema: Row })))).toMatchObject({
        _tag: "RecordError", reason: "encoding", address: { file: path, record: 2, line: 2 },
      })
    }
  })

  it("shares neither parser nor header state across concurrent runs and snapshots", async () => {
    const path = await file("id,n\na,1\nb,2")
    const input = Source.csv(path, { schema: Row })
    const [a, b] = await Promise.all([run(Frame.collect(input)), run(Frame.collect(input))])
    expect(a).toEqual([{ id: "a", n: 1 }, { id: "b", n: 2 }])
    expect(b).toEqual(a)
    expect(await run(Effect.scoped(Effect.gen(function*() {
      const stored = yield* Frame.materialize(input)
      yield* Effect.promise(() => fs.writeFile(path, "n,id\n3,changed"))
      return yield* Frame.collect(stored)
    })))).toEqual(a)
    expect(await run(Frame.collect(input))).toEqual([{ id: "changed", n: 3 }])
  })

  it("reports open and options errors", async () => {
    const path = join(dir, "missing.csv")
    const input = Source.csv(path, { schema: Row })
    expect(await failure(Frame.collect(input))).toBeInstanceOf(SourceError)
    expect(await failure(Frame.collect(input))).toMatchObject({ operation: "open", file: path, cause: { code: "ENOENT" } })
    for (const delimiter of ["", "::", '"', "\r", "\n", ",\n", ";\r\n", "\0", "🚌", "é"]) {
      expect(await failure(Frame.collect(Source.csv(path, { schema: Row, delimiter })))).toMatchObject({ _tag: "SourceError", operation: "options" })
    }
    for (const maxRecordBytes of [0, -1, NaN, Infinity, 1.5]) {
      expect(await failure(Frame.collect(Source.csv(path, { schema: Row, maxRecordBytes })))).toMatchObject({ _tag: "SourceError", operation: "options" })
    }
    expect(await failure(Frame.collect(Source.csv(path, { schema: Row, header: false as true })))).toMatchObject({ _tag: "SourceError", operation: "options" })
  })
})
