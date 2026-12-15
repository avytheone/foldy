import { mkdtemp, readFile, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Agg, Columns, type Executor, Expr, Frame, Rows, Sink } from "@foldy/frame"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"
import { expect, test } from "vitest"

function run<A, E>(effect: Effect.Effect<A, E, Executor>, layer = Polars.layer) {
  return Effect.runPromise(effect.pipe(Effect.provide(layer)))
}

async function parquet<A extends object>(
  data: pl.DataFrame, columns: { readonly [K in keyof A]-?: true },
  check: (source: Frame<A>, local: Frame<A>, dir: string) => Promise<void>,
) {
  const dir = await mkdtemp(join(tmpdir(), "polars-numeric-parity-"))
  try {
    const path = join(dir, "source.parquet")
    data.writeParquet(path)
    const local = Frame.fromRows(pl.readParquet(path).toRecords() as A[])
    await check(Polars.scanParquet<A>(path, columns), local, dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

const finiteError = { _tag: "DataViolation", rule: "non-finite-aggregate-input", message: "mean requires finite numbers" }
type NumberRow = { n: number | null }
const numbers = (values: (number | null)[]) => pl.DataFrame([pl.Series("n", values, pl.Float64)])
const mean = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(Frame.summarize($ => ({ avg: Agg.mean($.n) })))
const overflowMean = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(
  Columns.derive($ => ({ twice: $.n.mul(2) })),
  Frame.summarize($ => ({ avg: Agg.mean($.twice) })),
)

test.each(["collect", "preview"] as const)("%s mean rejects overflow after reading Parquet", output =>
  parquet<NumberRow>(numbers([Number.MAX_VALUE]), { n: true }, async (source, local) => {
    const terminal = output === "collect"
      ? Frame.collect(overflowMean(source)) : Frame.preview(overflowMean(source), { rows: 1 })
    expect(await run(Effect.flip(Frame.collect(overflowMean(local))), Frame.local)).toMatchObject(finiteError)
    expect(await run(Effect.result(terminal))).toMatchObject({ _tag: "Failure", failure: finiteError })
  }),
)

test("overflow in one mean group rejects the summary and preserves the existing Parquet file", () => {
  type Row = { id: string; n: number }
  const data = pl.DataFrame([pl.Series("id", ["ok", "overflow"], pl.String), pl.Series("n", [1, Number.MAX_VALUE], pl.Float64)])
  const grouped = <E, R>(frame: Frame<Row, E, R>) => frame.pipe(
    Columns.derive($ => ({ twice: $.n.mul(2) })),
    Frame.groupBy($ => ({ id: $.id })),
    Frame.summarize($ => ({ avg: Agg.mean($.twice) })),
  )
  return parquet<Row>(data, { id: true, n: true }, async (source, local, dir) => {
    expect(await run(Effect.flip(Frame.collect(grouped(local))), Frame.local)).toMatchObject(finiteError)
    expect(await run(Effect.flip(Frame.collect(grouped(source))))).toMatchObject(finiteError)
    expect(await run(Frame.collect(grouped(source.pipe(Rows.where($ => $.id.eq("ok"))))))).toEqual([{ id: "ok", avg: 2 }])
    const path = join(dir, "result.parquet")
    numbers([3, 5]).writeParquet(path)
    const before = await readFile(path)
    const outcome = await run(Effect.result(Frame.write(grouped(source), Sink.file("parquet", path, { mode: "replace" }))))
    expect(await readFile(path)).toEqual(before)
    expect((await readdir(dir)).sort()).toEqual(["result.parquet", "source.parquet"])
    expect(outcome).toMatchObject({ _tag: "Failure", failure: finiteError })
  })
})

test.each([
  ["NaN", numbers([null, NaN])],
  ["−Infinity", numbers([null, -Infinity])],
  ["numeric string", pl.DataFrame([pl.Series("n", [null, "5"], pl.String)])],
  ["boolean", pl.DataFrame([pl.Series("n", [null, true], pl.Bool)])],
  ["UInt64 (bigint)", pl.DataFrame([pl.Series("n", [null, 5n], pl.UInt64)])],
] as const)("mean rejects %s only when the value participates", (_, data) =>
  parquet<NumberRow>(data, { n: true }, async (source, local) => {
    expect(await run(Effect.flip(Frame.collect(mean(local))), Frame.local)).toMatchObject(finiteError)
    await run(Frame.check(mean(source)))
    expect(await run(Effect.result(Frame.preview(mean(source), { rows: 0 })))).toMatchObject({ _tag: "Failure", failure: finiteError })
    const nullOnly = source.pipe(Rows.where($ => $.n.isNull()))
    expect(await run(Frame.collect(mean(nullOnly)))).toEqual([{ avg: null }])
    expect(await run(Frame.collect(mean(source.pipe(Frame.limit(0)))))).toEqual([{ avg: null }])
  }),
)

test("mean and sum preserve small terms after cancellation of large values", () =>
  parquet<NumberRow>(numbers([1e20, 1, null, -1e20]), { n: true }, async (source, local, dir) => {
    const summary = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(
      Frame.summarize($ => ({ avg: Agg.mean($.n), sum: Agg.sum($.n) })),
    )
    const expected = [{ avg: 1 / 3, sum: 1 }]
    expect(await run(Frame.collect(summary(local)), Frame.local)).toEqual(expected)
    expect(await run(Frame.collect(summary(source)))).toEqual(expected)
    expect(await run(Frame.preview(summary(source), { rows: 1 }))).toEqual(expected)
    const target = join(dir, "mean.parquet")
    await run(Frame.write(summary(source), Sink.file("parquet", target)))
    expect(pl.readParquet(target).toRecords()).toEqual(expected)
  }),
)

test("grouped means retain precision and distinguish null, zero and empty input", () => {
  type Row = { id: string; n: number | null }
  const ids = ["a", "b", "a", "zero", "a", "b", "empty"]
  const values = [1e20, Number.MAX_VALUE, 1, 0, -1e20, Number.MAX_VALUE, null]
  const data = pl.DataFrame([pl.Series("id", ids, pl.String), pl.Series("n", values, pl.Float64)])
  const summary = <E, R>(frame: Frame<Row, E, R>) => frame.pipe(
    Frame.groupBy($ => ({ id: $.id })), Frame.summarize($ => ({ avg: Agg.mean($.n) })), Rows.orderBy($ => [$.id.asc()]),
  )
  return parquet<Row>(data, { id: true, n: true }, async (source, local) => {
    const expected = [{ id: "a", avg: 1 / 3 }, { id: "b", avg: Number.MAX_VALUE }, { id: "empty", avg: null }, { id: "zero", avg: 0 }]
    expect(await run(Frame.collect(summary(local)), Frame.local)).toEqual(expected)
    expect(await run(Frame.collect(summary(source)))).toEqual(expected)
    expect(await run(Frame.collect(summary(source.pipe(Frame.limit(0)))))).toEqual([])
  })
})

type Pair = { id: string; a: number | null; b: number | null }
const pairs = pl.DataFrame([
  pl.Series("id", ["both-nan", "greater", "left-nan", "left-null", "less", "right-nan", "right-null", "zero"], pl.String),
  pl.Series("a", [NaN, Infinity, NaN, null, -Infinity, 1, NaN, -0], pl.Float32),
  pl.Series("b", [NaN, 1, 1, NaN, 1, NaN, null, 0], pl.Float64),
])
const pairColumns = { id: true, a: true, b: true } as const

test("eq and ordered predicates return false for NaN and preserve null", () =>
  parquet<Pair>(pairs, pairColumns, async (source, local) => {
    const predicates = <E, R>(frame: Frame<Pair, E, R>) => frame.pipe(Columns.select($ => ({
      id: $.id, eq: $.a.eq($.b), gt: $.a.gt($.b), gte: $.a.gte($.b), lt: $.a.lt($.b), lte: $.a.lte($.b),
    })))
    const expected = await run(Frame.collect(predicates(local)), Frame.local)
    expect(await run(Frame.collect(predicates(source)))).toEqual(expected)
  }),
)

test("a NaN literal compares as false with numbers and null with null", () =>
  parquet<NumberRow>(numbers([5, null]), { n: true }, async source => {
    const compared = source.pipe(Columns.select($ => ({ eq: $.n.eq(NaN), gte: Expr.literal(NaN).gte($.n) })))
    expect(await run(Frame.collect(compared))).toEqual([{ eq: false, gte: false }, { eq: null, gte: null }])
  }),
)

test("filter, countWhere and share distinguish false for NaN from unknown for null", () =>
  parquet<Pair>(pairs, pairColumns, async (source, local) => {
    const selected = <E, R>(frame: Frame<Pair, E, R>) => frame.pipe(
      Rows.where($ => $.a.gte($.b)), Columns.select($ => ({ id: $.id })),
    )
    const summary = <E, R>(frame: Frame<Pair, E, R>) => frame.pipe(Frame.summarize($ => ({
      equal: Agg.countWhere($.a.eq($.b)), above: Agg.countWhere($.a.gt($.b)), share: Agg.share($.a.gt($.b)),
    })))
    const filtered = [{ id: "greater" }, { id: "zero" }]
    const totals = [{ equal: 1, above: 1, share: 1 / 6 }]
    expect(await run(Frame.collect(selected(local)), Frame.local)).toEqual(filtered)
    expect(await run(Frame.collect(summary(local)), Frame.local)).toEqual(totals)
    expect(await run(Frame.collect(selected(source)))).toEqual(filtered)
    expect(await run(Frame.collect(summary(source)))).toEqual(totals)
  }),
)

test("predicates preserve strings, booleans and integers without casting to Float64", () => {
  type Row = { s: string; flag: boolean | null; i: number }
  const data = pl.DataFrame([
    pl.Series("s", ["NaN", "2", "10"], pl.String), pl.Series("flag", [true, false, null], pl.Bool),
    pl.Series("i", [10, 2, 10], pl.Int32),
  ])
  return parquet<Row>(data, { s: true, flag: true, i: true }, async (source, local) => {
    const selected = <E, R>(frame: Frame<Row, E, R>) => frame.pipe(Columns.select($ => ({
      stringEq: $.s.eq("NaN"), stringGt: $.s.gt("10"), boolEq: $.flag.eq(true), intEq: $.i.eq(10),
    })))
    expect(await run(Frame.collect(selected(source)))).toEqual(await run(Frame.collect(selected(local)), Frame.local))
  })
})

test("orderBy validates computed keys even for a zero-row preview", () =>
  parquet<NumberRow>(numbers([Number.MAX_VALUE]), { n: true }, async (source, local) => {
    const order = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(
      Columns.derive($ => ({ inf: $.n.mul(2) })),
      Rows.orderBy($ => [$.inf.sub($.inf).desc()]),
    )
    const expected = { _tag: "DataViolation", rule: "unordered-sort-key" }
    await run(Frame.check(order(source)))
    expect(await run(Effect.flip(Frame.collect(order(local))), Frame.local)).toMatchObject(expected)
    expect(await run(Effect.result(Frame.preview(order(source), { rows: 0 })))).toMatchObject({ _tag: "Failure", failure: expected })
    expect(await run(Frame.collect(order(source.pipe(Frame.limit(0)))))).toEqual([])
    const constantNaN = Rows.orderBy(() => [Expr.literal(NaN).asc()])
    expect(await run(Effect.result(Frame.collect(source.pipe(constantNaN))))).toMatchObject({ _tag: "Failure", failure: expected })
    expect(await run(Frame.collect(source.pipe(Frame.limit(0), constantNaN)))).toEqual([])
    expect(await run(Frame.collect(source.pipe(Rows.orderBy(() => [Expr.literal(0).asc()]))))).toEqual([{ n: Number.MAX_VALUE }])
  }),
)

test("Int64 stays exact in aggregates and string conversions", () => {
  const data = pl.DataFrame([pl.Series("n", [9007199254740992n, 9007199254740993n], pl.UInt64).cast(pl.Int64)])
  return parquet<NumberRow>(data, { n: true }, async source => {
    const summary = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(
      Frame.summarize($ => ({ avg: Agg.mean($.n), sum: Agg.sum($.n) })),
    )
    expect(await run(Effect.result(Frame.collect(mean(source))))).toMatchObject({
      _tag: "Failure", failure: { _tag: "UnsupportedOperation", operation: "agg.mean on Int64 values" },
    })
    expect(await run(Effect.result(Frame.collect(source.pipe(Frame.summarize($ => ({ sum: Agg.sum($.n) }))))))).toMatchObject({
      _tag: "Failure", failure: { _tag: "UnsupportedOperation", operation: "agg.sum on Int64 values" },
    })
    expect(await run(Frame.collect(summary(source.pipe(Frame.limit(0)))))).toEqual([{ avg: null, sum: null }])
    const text = source.pipe(Columns.select($ => ({ n: $.n.asString() })))
    expect(await run(Frame.collect(text))).toEqual([{ n: "9007199254740992" }, { n: "9007199254740993" }])
  })
})
