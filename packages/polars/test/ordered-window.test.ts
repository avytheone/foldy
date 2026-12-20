import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Frame, Num, Text, Time } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import { Effect } from "effect"
import pl from "nodejs-polars"
import { afterAll, beforeAll, expect, test } from "vitest"
import { counts, type Count, history } from "../../frame/examples/ordered-window.ts"

const run = <A, E>(effect: Effect.Effect<A, E, Frame.Executor>) =>
  Effect.runPromise(effect.pipe(Effect.provide(Polars.layer)))

let dir: string
beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), "foldy-window-")) })
afterAll(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

function source<A extends object>(name: string, data: pl.DataFrame, columns: { readonly [K in keyof A]-?: true }) {
  const path = join(dir, name + ".parquet")
  data.writeParquet(path)
  return Parquet.scan<A>(path, columns)
}

const fields = { sku: true, day: true, id: true, copies: true } as const
const reordered = [5, 6, 3, 0, 4, 2, 1].map(i => counts[i]!)
function inventory(name: string, rows: readonly Count[]) {
  return source<Count>(name, pl.DataFrame([
    pl.Series("sku", rows.map(r => r.sku), pl.String), pl.Series("id", rows.map(r => r.id), pl.Int32),
    pl.Series("day", rows.map(r => r.day), pl.Int32), pl.Series("copies", rows.map(r => r.copies), pl.Int32),
  ]), fields)
}

test.each([{ name: "mixed", rows: reordered }, { name: "empty", rows: [] }, { name: "unknown", rows: [counts[6]!] }])(
  "preserves input positions and partition bounds on $name Parquet", async ({ name, rows }) => {
    const plan = history(inventory(name, rows))
    const local = history(Frame.fromRows(rows))
    const expected = await Effect.runPromise(Frame.collect(local).pipe(Effect.provide(Frame.local)))
    await run(Frame.check(plan))
    expect(await run(Frame.collect(plan))).toEqual(expected)
    expect(await run(Frame.preview(plan, { rows: 2 }))).toEqual(expected.slice(0, 2))
    expect(await run(Frame.collect(plan.pipe(Frame.limit(1))))).toEqual(expected.slice(0, 1))
    expect(await run(Frame.collect(plan.pipe(Frame.where($ => $.nextKnown.isNotNull()))))).toEqual(
      expected.filter(row => row.nextKnown !== null),
    )
    expect(await run(Frame.collect(plan.pipe(Frame.where($ => $.id.eq(3)))))).toEqual(expected.filter(row => row.id === 3))
  },
)

test("a filtering join after a window sees history from rows it later removes", async () => {
  const ids = [{ id: 3 }, { id: 3 }, { id: 6 }]
  const filter = source<{ id: number }>("ids", pl.DataFrame(ids), { id: true })
  const file = inventory("joined", reordered)
  const before = (input: Frame<Count>, keys: Frame<{ id: number }>) => history(input.pipe(
    Frame.join(keys, { on: ["id"], how: "semi", cardinality: "many-to-many" }),
  ))
  const after = (input: Frame<Count>, keys: Frame<{ id: number }>) => history(input).pipe(
    Frame.join(keys, { on: ["id"], how: "semi", cardinality: "many-to-many" }),
  )
  const project = (plan: Frame<{ id: number; position: number; lastKnown: number | null }>) => plan.pipe(
    Frame.select($ => ({ id: $.id, position: $.position, copies: $.lastKnown })),
    Frame.collect,
  )
  for (const [plan, expected] of [
    [before, [{ id: 6, position: 2, copies: null }, { id: 3, position: 1, copies: null }]],
    [after, [{ id: 6, position: 6, copies: 0 }, { id: 3, position: 3, copies: 4 }]],
  ] as const) {
    const local = plan(Frame.fromRows(reordered), Frame.fromRows(ids))
    expect(await Effect.runPromise(project(local).pipe(Effect.provide(Frame.local)))).toEqual(expected)
    expect(await run(project(plan(file, filter)))).toEqual(expected)
  }
})

test("computes against the input, reuses expressions and removes all internal names on write", async () => {
  const data = inventory("project", reordered)
  const plan = (input: Frame<Count>) => input.pipe(
    Frame.derive($ => ({ __foldy_window_0: $.id })),
    Frame.window({
      partitionBy: $ => [Text.lower($.sku), Frame.literal(true)], orderBy: $ => [$.day.asc(), $.id.asc()],
      derive: ($, w) => {
        const previous = w.forwardFill($.copies)
        return {
          __foldy_window_1: $.id, copies: previous, original: $.copies, current: w.rowNumber(),
          delta: Num.abs(previous.sub(w.lag($.copies))), larger: previous.gt(1),
          previousTitle: w.lag(Text.upper($.sku)), nextNext: w.lead($.id, 2),
          guarded: Frame.ifElse(w.rowNumber().eq(1), previous, w.backwardFill($.copies)).fillNull(-1),
          constant: w.lag(Frame.literal(8)), distant: w.lead($.id, Number.MAX_SAFE_INTEGER),
        }
      },
    }),
    Frame.window({
      partitionBy: () => [], orderBy: $ => [$.id.desc()],
      derive: ($, w) => ({ totalOrder: w.rowNumber(), future: w.lead($.copies) }),
    }),
  )
  const expected = await Effect.runPromise(Frame.collect(plan(Frame.fromRows(reordered))).pipe(Effect.provide(Frame.local)))
  const native = plan(data)
  expect(await run(Frame.collect(native))).toEqual(expected)
  const out = join(dir, "filled.parquet")
  await run(Frame.write(native, Parquet.target(out)))
  const written = pl.readParquet(out)
  expect(written.columns).toEqual(Object.keys(expected[0]!))
  expect(written.toRecords()).toEqual(expected)
})

test("retains complete ties, null-last order and falsy values across composite partitions", async () => {
  type Row = { g: string | null; h: number; n: number | null; flag: boolean | null; s: string | null }
  const rows: Row[] = [
    { g: null, h: 1, n: null, flag: null, s: null }, { g: "a", h: 1, n: 1, flag: true, s: null },
    { g: null, h: 1, n: 2, flag: false, s: "" }, { g: null, h: 1, n: 2, flag: null, s: null },
    { g: "a", h: 2, n: 2, flag: null, s: null }, { g: null, h: 1, n: 2, flag: null, s: "last" },
  ]
  const query = (input: Frame<Row>) => input.pipe(Frame.window({
    partitionBy: $ => [$.g, $.h], orderBy: $ => [$.n.desc()],
    derive: ($, w) => ({
      pos: w.rowNumber(), lastFlag: w.forwardFill($.flag), nextFlag: w.backwardFill($.flag),
      lastText: w.forwardFill($.s), nextText: w.backwardFill($.s), before: w.lag($.s),
    }),
  }))
  const file = source<Row>("ties", pl.DataFrame(rows), { g: true, h: true, n: true, flag: true, s: true })
  expect(await run(Frame.collect(query(file)))).toEqual(
    await Effect.runPromise(Frame.collect(query(Frame.fromRows(rows))).pipe(Effect.provide(Frame.local))),
  )
})

test("compares strings in UTF-16 order without rewriting the input or breaking ties", async () => {
  const values = [
    null, "", "\uE001", "\u{10ffff}", "\u{10000}", "\uE000", "\uFFFF", "\uD7FF", "я",
    "a\uE000", "a🕰️", "a🕰️", "a", "a\uFFFF", "a\u{10ffff}\uE000", "a\uE001\uE000",
  ]
  const rows = values.map((value, id) => ({ id, value }))
  type Row = typeof rows[number]
  const file = source<Row>("utf16", pl.DataFrame(rows), { id: true, value: true })
  for (const desc of [true, false]) {
    const order = ($: Frame.Fields<Row>) => [desc ? $.value.desc() : $.value.asc()] as const
    const plan = (input: Frame<Row>) => Frame.window(input, {
      partitionBy: () => [], orderBy: order,
      derive: ($, w) => ({ pos: w.rowNumber(), before: w.lag($.value), after: w.lead($.value) }),
    })
    const expected = await Effect.runPromise(Frame.collect(plan(Frame.fromRows(rows))).pipe(Effect.provide(Frame.local)))
    expect(await run(Frame.collect(plan(file)))).toEqual(expected)
    const sorted = [...expected].sort((a, b) => a.pos - b.pos).map(({ id, value }) => ({ id, value }))
    expect(await run(Frame.collect(file.pipe(Frame.orderBy(order))))).toEqual(sorted)
  }
})

test("keeps wide integers exact and broadcasts constants across a single unpartitioned sequence", async () => {
  type Row = { n: bigint | null }
  const big = 18_446_744_073_709_551_615n
  const file = source<Row>("wide", pl.DataFrame([
    pl.Series("n", [null, String(big), null, "0"], pl.String).cast(pl.UInt64),
  ]), { n: true })
  const plan = file.pipe(Frame.window({
    partitionBy: () => [], orderBy: () => [Frame.literal("tie").asc()],
    derive: ($, w) => ({
      pos: w.rowNumber(), prior: w.forwardFill($.n), later: w.backwardFill($.n),
      constant: w.lead(Frame.literal(1)), missing: w.forwardFill(Frame.literal(null)),
    }),
  }))
  expect(await run(Frame.collect(plan))).toEqual([
    { n: null, pos: 1, prior: null, later: big, constant: 1, missing: null },
    { n: big, pos: 2, prior: big, later: big, constant: 1, missing: null },
    { n: null, pos: 3, prior: big, later: 0n, constant: 1, missing: null },
    { n: 0n, pos: 4, prior: 0n, later: 0n, constant: null, missing: null },
  ])
})

test("checks valid and invalid window nodes without touching Parquet", async () => {
  const missing = Parquet.scan<Count>("missing.parquet", fields)
  await run(Frame.check(history(missing)))
  let other!: Frame.Expr<number>, borrowed!: Frame.Expr<number>
  Frame.window(Parquet.scan<Count>("other.parquet", fields), {
    partitionBy: () => [], orderBy: $ => [$.day.asc()],
    derive: ($, w) => ({ foreign: other = $.day, position: borrowed = w.rowNumber() }),
  })
  const asc = ($: Frame.Fields<Count>) => [$.id.asc()] as const
  for (const plan of [
    Frame.window(missing, { partitionBy: () => [], orderBy: asc, derive: () => ({ n: borrowed }) }),
    Frame.window(missing, { partitionBy: () => [], orderBy: asc, derive: ($, w) => ({ n: w.lag($.id, 0) }) }),
    Frame.window(missing, { partitionBy: () => [], orderBy: asc, derive: ($, w) => ({ n: w.lead($.id, 1.5) }) }),
    Frame.window(missing, { partitionBy: () => [], orderBy: asc, derive: (_, w) => ({ n: w.lead(w.rowNumber()) }) }),
    Frame.window(missing, { partitionBy: () => [], orderBy: asc, derive: ($, w) => ({ n: w.forwardFill(w.lag($.id)) }) }),
    Frame.window(missing, { partitionBy: () => [], orderBy: asc, derive: (_, w) => ({ n: w.backwardFill(other) }) }),
  ]) {
    expect(await run(Effect.flip(Frame.check(plan)))).toBeInstanceOf(Frame.InvalidPlan)
    expect(await run(Effect.flip(Frame.collect(plan)))).toBeInstanceOf(Frame.InvalidPlan)
  }
  for (const plan of [
    Frame.window(missing, { partitionBy: () => [], frame: "whole-partition", derive: ($, w) => ({ n: w.max($.day) }) }),
    Frame.window(missing, { partitionBy: () => [], orderBy: asc, derive: ($, w) => ({ n: w.lag($.copies.sqrt()) }) }),
    Frame.window(missing, { partitionBy: () => [], orderBy: asc, derive: ($, w) => ({ n: w.lead(Time.parseDate($.sku)) }) }),
  ]) {
    expect(await run(Effect.flip(Frame.check(plan)))).toBeInstanceOf(Frame.UnsupportedOperation)
    expect(await run(Effect.flip(Frame.collect(plan)))).toBeInstanceOf(Frame.UnsupportedOperation)
  }
})

test("rejects NaN order keys even when the value is outside the preview", async () => {
  const file = source<{ n: number }>("invalid", pl.DataFrame({ n: [1, 2, NaN] }), { n: true })
  const result = file.pipe(Frame.window({
    partitionBy: () => [], orderBy: $ => [$.n.asc()], derive: (_, w) => ({ position: w.rowNumber() }),
  }))
  await run(Frame.check(result))
  expect(await run(Effect.flip(Frame.preview(result, { rows: 1 })))).toMatchObject({
    _tag: "DataViolation", rule: "unordered-sort-key",
  })
})
