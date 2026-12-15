import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Columns, type Executor, Frame, Rows, Sink } from "@foldy/frame"
import { Polars } from "@foldy/polars"
import { Effect } from "effect"
import pl from "nodejs-polars"
import { afterAll, beforeAll, expect, it } from "vitest"

const run = <A, E>(effect: Effect.Effect<A, E, Executor>) => Effect.runPromise(effect.pipe(Effect.provide(Polars.layer)))
const local = <A extends object>(frame: Frame<A>) => Effect.runPromise(Frame.collect(frame).pipe(Effect.provide(Frame.local)))
type Row = { id: string; route: string | null; slot: number; payload: string[] }
const columns = { id: true, route: true, slot: true, payload: true } as const
const rows: Row[] = [
  { id: "f", route: "T7", slot: 1, payload: ["six"] }, { id: "e", route: "M2", slot: 1, payload: ["five"] },
  { id: "a", route: "T7", slot: 1, payload: ["one"] }, { id: "c", route: "T7", slot: 2, payload: ["three"] },
  { id: "b", route: null, slot: 1, payload: ["two"] }, { id: "d", route: null, slot: 1, payload: ["four"] },
  { id: "g", route: "M2", slot: 1, payload: ["seven"] }, { id: "h", route: "A1", slot: 1, payload: ["eight"] },
]
let dir: string
let source: Frame<Row>, empty: Frame<Row>

function parquet<A extends object>(name: string, data: pl.DataFrame, names: { readonly [K in keyof A]-?: true }): Frame<A> {
  const path = join(dir, `${name}.parquet`)
  data.writeParquet(path)
  return Polars.scanParquet<A>(path, names)
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "frame-polars-drop-duplicates-"))
  const data = pl.DataFrame({
    id: rows.map(row => row.id), route: rows.map(row => row.route),
    slot: pl.Series("slot", rows.map(row => row.slot), pl.Int32), payload: rows.map(row => row.payload),
  })
  source = parquet<Row>("source", data, columns)
  empty = parquet<Row>("empty", data.head(0), columns)
})
afterAll(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

it.each([
  [undefined, ["a", "b", "c", "e", "h"]],
  ["last", ["c", "d", "f", "g", "h"]],
  ["none", ["c", "h"]],
] as const)("keeps representatives in current row order (%s), including non-key lists", async (keep, ids) => {
  const deduplicate = Rows.dropDuplicates({ by: ["route", "slot"], ...(keep !== undefined && { keep }) })
  const transform = (input: Frame<Row>) => input.pipe(Rows.orderBy($ => [$.id.asc()]), deduplicate)
  const expected = ids.map(id => rows.find(row => row.id === id))
  const query = transform(source)
  expect(await run(Frame.collect(query))).toEqual(expected)
  expect(await local(transform(Frame.fromRows(rows)))).toEqual(expected)
  expect(await run(Frame.preview(query, { rows: 1 }))).toEqual(expected.slice(0, 1))
  expect(await run(Frame.collect(query.pipe(Columns.select($ => ({ id: $.id })))))).toEqual(ids.map(id => ({ id })))
})

it("preserves the complete empty Parquet schema and does not open files to validate names", async () => {
  const unread = Polars.scanParquet<Row>(join(dir, "unread.parquet"), columns)
  await run(Frame.check(unread.pipe(Rows.dropDuplicates({ by: ["route"] }))))
  type Options = { readonly by: readonly ["route"]; readonly keep?: "first" }
  for (const input of [{ by: [] }, { by: [""] }, { by: ["route", "route"] }, { by: ["wrong"] }, { by: ["route"], keep: "any" }]) {
    const plan = unread.pipe(Rows.dropDuplicates(input as unknown as Options), Frame.limit(0))
    expect(await run(Effect.flip(Frame.check(plan)))).toMatchObject({ _tag: "InvalidPlan" })
    expect(await run(Effect.flip(Frame.collect(plan)))).toMatchObject({ _tag: "InvalidPlan" })
  }
  const onlyDuplicates = source.pipe(Rows.where($ => $.slot.eq(1).and($.route.eq("T7"))))
  for (const [i, input] of [empty, onlyDuplicates].entries()) {
    const plan = input.pipe(Rows.dropDuplicates({ by: ["route"], keep: "none" }))
    const path = join(dir, `empty-result-${i}.parquet`)
    await run(Frame.write(plan, Sink.file("parquet", path)))
    const saved = await pl.scanParquet(path).collect()
    expect(saved.height).toBe(0)
    expect(saved.columns).toEqual(Object.keys(columns))
    expect(saved.schema.payload.variant).toBe("List")
  }
})

it("rejects unsupported physical keys without rejecting the same column as payload", async () => {
  const query = source.pipe(Rows.dropDuplicates({ by: ["payload"] }), Columns.select($ => ({ id: $.id })))
  await run(Frame.check(query))
  expect(await run(Effect.flip(Frame.preview(query, { rows: 0 })))).toMatchObject({
    _tag: "UnsupportedOperation", operation: "frame.dropDuplicates on unsupported physical key columns",
  })
})

it("does not coerce wide integers and leaves signed Int64 checks at the final JS boundary", async () => {
  const values = [9007199254740992n, 9007199254740993n, 9007199254740992n]
  const native = parquet<{ id: string; unsigned: bigint; signed: bigint }>("wide", pl.DataFrame({
    id: ["one", "two", "three"], unsigned: pl.Series("unsigned", values, pl.UInt64),
  }).lazy().withColumns(pl.col("unsigned").cast(pl.Int64).alias("signed")).collectSync(), { id: true, unsigned: true, signed: true })
  for (const by of [["unsigned"], ["signed"]] as const) {
    const report = native.pipe(Rows.dropDuplicates({ by, keep: "last" }))
    const result = report.pipe(Columns.select($ => ({ id: $.id, unsigned: $.unsigned })))
    expect(await run(Frame.collect(result))).toEqual([{ id: "two", unsigned: values[1] }, { id: "three", unsigned: values[2] }])
    expect(await run(Effect.flip(Frame.collect(report)))).toMatchObject({
      _tag: "UnsupportedOperation", operation: 'Polars JavaScript output for column "signed" containing signed Int64',
    })
  }
})

it("matches local NaN and signed-zero key equality without rewriting retained cells", async () => {
  const values = [NaN, -0, NaN, +0, null]
  const ids = ["nan-first", "minus", "nan-last", "plus", "missing"]
  const native = parquet<{ id: string; n: number | null }>("float", pl.DataFrame({
    id: ids, n: pl.Series("n", values, pl.Float64),
  }), { id: true, n: true })
  const memory = Frame.fromRows(values.map((n, i) => ({ id: ids[i]!, n })))
  for (const keep of ["first", "last", "none"] as const) {
    const deduplicate = Rows.dropDuplicates({ by: ["n"], keep })
    expect(await run(Frame.collect(native.pipe(deduplicate)))).toEqual(await local(memory.pipe(deduplicate)))
  }
})
