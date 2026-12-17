import { mkdtemp, readFile, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"
import { expect, test } from "vitest"

function run<A, E>(effect: Effect.Effect<A, E, Frame.Executor>, layer = Polars.layer) {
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
    await check(Parquet.scan<A>(path, columns), local, dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

const finiteError = { _tag: "DataViolation", rule: "non-finite-aggregate-input", message: "mean requires finite numbers" }
type NumberRow = { n: number | null }
const numbers = (values: (number | null)[]) => pl.DataFrame([pl.Series("n", values, pl.Float64)])

test("numeric features preserve nulls and only check branches that contribute to a row", () =>
  parquet<NumberRow>(numbers([-2, 0, 1, 4, null]), { n: true }, async (source, local) => {
    const select = (frame: Frame<NumberRow>) => frame.pipe(Frame.select($ => ({
      root: Frame.ifElse($.n.gte(0), $.n.sqrt(), null),
      log: Frame.ifElse($.n.gt(0), $.n.log(), null),
      safe: Frame.ifElse($.n.gt(0), Frame.ifElse($.n.gt(1), $.n.sub(1).log(), 0), 0),
      fallback: $.n.fillNull($.n.fillNull(1).log()),
      power: $.n.exp(),
    })))
    const expected = await run(Frame.collect(select(local)), Frame.local)
    const actual = await run(Frame.collect(select(source)))
    expect(actual).toHaveLength(expected.length)
    for (let i = 0; i < actual.length; i++) {
      for (const key of ["root", "log", "safe", "fallback", "power"] as const) {
        const value = actual[i]![key], target = expected[i]![key]
        if (target === null || target === 0) expect(value).toBe(target)
        else {
          expect(value).not.toBeNull()
          expect(Math.abs(value! - target)).toBeLessThanOrEqual(2 * Number.EPSILON * Math.abs(target))
        }
      }
    }
    for (const op of ["log", "sqrt", "exp"] as const) {
      const query = source.pipe(Frame.select($ => ({ value: $.n.mul(200)[op]() })))
      await run(Frame.check(query))
      expect(await run(Effect.flip(Frame.collect(query)))).toMatchObject({
        _tag: "DataViolation", rule: op === "exp" ? "numeric-range" : "numeric-domain",
      })
    }
  }),
)

test("paired summaries broadcast constants and validate only complete pairs", async () => {
  type Row = { x: number | null; y: number | null }
  const data = (y: number | null) => pl.DataFrame([
    pl.Series("x", [1, 3, Infinity, null], pl.Float64),
    pl.Series("y", [8, 2, y, NaN], pl.Float64),
  ])
  const pairs = (frame: Frame<Row>) => frame.pipe(
    Frame.summarize($ => ({ cov: Frame.covariance($.x, $.y), r: Frame.correlation($.x, $.y) })), Frame.collect,
  )
  const constants = (frame: Frame<Row>) => frame.pipe(Frame.limit(2), Frame.summarize($ => ({
    cov: Frame.covariance(Frame.literal(5), $.y), r: Frame.correlation($.x, Frame.literal(0)),
  })), Frame.collect)
  await parquet<Row>(data(null), { x: true, y: true }, async (source, local) => {
    expect(await run(pairs(local), Frame.local)).toEqual([{ cov: -6, r: -1 }])
    expect(await run(pairs(source))).toEqual([{ cov: -6, r: -1 }])
    expect(await run(constants(local), Frame.local)).toEqual([{ cov: 0, r: null }])
    expect(await run(constants(source))).toEqual([{ cov: 0, r: null }])
  })
  await parquet<Row>(data(4), { x: true, y: true }, async (source, local) => {
    const invalid = { _tag: "DataViolation", rule: "non-finite-aggregate-input" }
    expect(await run(Effect.flip(pairs(local)), Frame.local)).toMatchObject(invalid)
    expect(await run(Effect.flip(pairs(source)))).toMatchObject(invalid)
  })
})

test("second moments use the same pairs and retain small group differences in Parquet", () => {
  type Row = { group: string; x: number | null; y: number | null }
  const big = 2 ** 52
  const data = pl.DataFrame([
    pl.Series("group", ["a", "a", "b", "a", "b"], pl.String),
    pl.Series("x", [big, big + 1, null, big + 2, 4], pl.Float64),
    pl.Series("y", [4, null, 50, 0, 2], pl.Float64),
  ])
  const grouped = (frame: Frame<Row>) => frame.pipe(
    Frame.groupBy($ => ({ group: $.group })),
    Frame.summarize($ => ({
      v: Frame.variance($.x), sd: Frame.stdDev($.x, { ddof: 0 }), c: Frame.covariance($.x, $.y), r: Frame.correlation($.x, $.y),
    })),
    Frame.orderBy($ => [$.group.asc()]),
  )
  return parquet<Row>(data, { group: true, x: true, y: true }, async (source, local) => {
    const expected = await run(Frame.collect(grouped(local)), Frame.local)
    expect(await run(Frame.collect(grouped(source)))).toEqual(expected)
    const global = (frame: Frame<Row>) => frame.pipe(Frame.summarize($ => ({ r: Frame.correlation($.x, $.y) })), Frame.collect)
    expect(await run(global(source))).toEqual(await run(global(local), Frame.local))
    expect(await run(global(source.pipe(Frame.limit(0))))).toEqual([{ r: null }])
    const overflow = (frame: Frame<Row>) => frame.pipe(Frame.summarize($ => ({ v: Frame.variance($.x.mul(1e300)) })), Frame.collect)
    expect(await run(Effect.flip(overflow(source)))).toMatchObject({ _tag: "DataViolation" })
  })
})
const mean = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(Frame.summarize($ => ({ avg: Frame.mean($.n) })))
const overflowMean = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(
  Frame.derive($ => ({ twice: $.n.mul(2) })),
  Frame.summarize($ => ({ avg: Frame.mean($.twice) })),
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
    Frame.derive($ => ({ twice: $.n.mul(2) })),
    Frame.groupBy($ => ({ id: $.id })),
    Frame.summarize($ => ({ avg: Frame.mean($.twice) })),
  )
  return parquet<Row>(data, { id: true, n: true }, async (source, local, dir) => {
    expect(await run(Effect.flip(Frame.collect(grouped(local))), Frame.local)).toMatchObject(finiteError)
    expect(await run(Effect.flip(Frame.collect(grouped(source))))).toMatchObject(finiteError)
    expect(await run(Frame.collect(grouped(source.pipe(Frame.where($ => $.id.eq("ok"))))))).toEqual([{ id: "ok", avg: 2 }])
    const path = join(dir, "result.parquet")
    numbers([3, 5]).writeParquet(path)
    const before = await readFile(path)
    const outcome = await run(Effect.result(Frame.write(grouped(source), Parquet.target(path, { mode: "replace" }))))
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
    const nullOnly = source.pipe(Frame.where($ => $.n.isNull()))
    expect(await run(Frame.collect(mean(nullOnly)))).toEqual([{ avg: null }])
    expect(await run(Frame.collect(mean(source.pipe(Frame.limit(0)))))).toEqual([{ avg: null }])
  }),
)

test("mean and sum preserve small terms after cancellation of large values", () =>
  parquet<NumberRow>(numbers([1e20, 1, null, -1e20]), { n: true }, async (source, local, dir) => {
    const summary = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(
      Frame.summarize($ => ({ avg: Frame.mean($.n), sum: Frame.sum($.n) })),
    )
    const expected = [{ avg: 1 / 3, sum: 1 }]
    expect(await run(Frame.collect(summary(local)), Frame.local)).toEqual(expected)
    expect(await run(Frame.collect(summary(source)))).toEqual(expected)
    expect(await run(Frame.preview(summary(source), { rows: 1 }))).toEqual(expected)
    const target = join(dir, "mean.parquet")
    await run(Frame.write(summary(source), Parquet.target(target)))
    expect(pl.readParquet(target).toRecords()).toEqual(expected)
  }),
)

test("grouped means retain precision and distinguish null, zero and empty input", () => {
  type Row = { id: string; n: number | null }
  const ids = ["a", "b", "a", "zero", "a", "b", "empty"]
  const values = [1e20, Number.MAX_VALUE, 1, 0, -1e20, Number.MAX_VALUE, null]
  const data = pl.DataFrame([pl.Series("id", ids, pl.String), pl.Series("n", values, pl.Float64)])
  const summary = <E, R>(frame: Frame<Row, E, R>) => frame.pipe(
    Frame.groupBy($ => ({ id: $.id })), Frame.summarize($ => ({ avg: Frame.mean($.n) })), Frame.orderBy($ => [$.id.asc()]),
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
    const predicates = <E, R>(frame: Frame<Pair, E, R>) => frame.pipe(Frame.select($ => ({
      id: $.id, eq: $.a.eq($.b), gt: $.a.gt($.b), gte: $.a.gte($.b), lt: $.a.lt($.b), lte: $.a.lte($.b),
    })))
    const expected = await run(Frame.collect(predicates(local)), Frame.local)
    expect(await run(Frame.collect(predicates(source)))).toEqual(expected)
  }),
)

test("a NaN literal compares as false with numbers and null with null", () =>
  parquet<NumberRow>(numbers([5, null]), { n: true }, async source => {
    const compared = source.pipe(Frame.select($ => ({ eq: $.n.eq(NaN), gte: Frame.literal(NaN).gte($.n) })))
    expect(await run(Frame.collect(compared))).toEqual([{ eq: false, gte: false }, { eq: null, gte: null }])
  }),
)

test("filter, countWhere and share distinguish false for NaN from unknown for null", () =>
  parquet<Pair>(pairs, pairColumns, async (source, local) => {
    const selected = <E, R>(frame: Frame<Pair, E, R>) => frame.pipe(
      Frame.where($ => $.a.gte($.b)), Frame.select($ => ({ id: $.id })),
    )
    const summary = <E, R>(frame: Frame<Pair, E, R>) => frame.pipe(Frame.summarize($ => ({
      equal: Frame.countWhere($.a.eq($.b)), above: Frame.countWhere($.a.gt($.b)), share: Frame.share($.a.gt($.b)),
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
    const selected = <E, R>(frame: Frame<Row, E, R>) => frame.pipe(Frame.select($ => ({
      stringEq: $.s.eq("NaN"), stringGt: $.s.gt("10"), boolEq: $.flag.eq(true), intEq: $.i.eq(10),
    })))
    expect(await run(Frame.collect(selected(source)))).toEqual(await run(Frame.collect(selected(local)), Frame.local))
  })
})

test("orderBy validates computed keys even for a zero-row preview", () =>
  parquet<NumberRow>(numbers([Number.MAX_VALUE]), { n: true }, async (source, local) => {
    const order = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(
      Frame.derive($ => ({ inf: $.n.mul(2) })),
      Frame.orderBy($ => [$.inf.sub($.inf).desc()]),
    )
    const expected = { _tag: "DataViolation", rule: "unordered-sort-key" }
    await run(Frame.check(order(source)))
    expect(await run(Effect.flip(Frame.collect(order(local))), Frame.local)).toMatchObject(expected)
    expect(await run(Effect.result(Frame.preview(order(source), { rows: 0 })))).toMatchObject({ _tag: "Failure", failure: expected })
    expect(await run(Frame.collect(order(source.pipe(Frame.limit(0)))))).toEqual([])
    const constantNaN = Frame.orderBy(() => [Frame.literal(NaN).asc()])
    expect(await run(Effect.result(Frame.collect(source.pipe(constantNaN))))).toMatchObject({ _tag: "Failure", failure: expected })
    expect(await run(Frame.collect(source.pipe(Frame.limit(0), constantNaN)))).toEqual([])
    expect(await run(Frame.collect(source.pipe(Frame.orderBy(() => [Frame.literal(0).asc()]))))).toEqual([{ n: Number.MAX_VALUE }])
  }),
)

test("Int64 stays exact in aggregates and string conversions", () => {
  const data = pl.DataFrame([pl.Series("n", [9007199254740992n, 9007199254740993n], pl.UInt64).cast(pl.Int64)])
  return parquet<NumberRow>(data, { n: true }, async source => {
    const summary = <E, R>(frame: Frame<NumberRow, E, R>) => frame.pipe(
      Frame.summarize($ => ({ avg: Frame.mean($.n), sum: Frame.sum($.n) })),
    )
    expect(await run(Effect.result(Frame.collect(mean(source))))).toMatchObject({
      _tag: "Failure", failure: { _tag: "UnsupportedOperation", operation: "agg.mean on Int64 values" },
    })
    expect(await run(Effect.result(Frame.collect(source.pipe(Frame.summarize($ => ({ sum: Frame.sum($.n) }))))))).toMatchObject({
      _tag: "Failure", failure: { _tag: "UnsupportedOperation", operation: "agg.sum on Int64 values" },
    })
    expect(await run(Frame.collect(summary(source.pipe(Frame.limit(0)))))).toEqual([{ avg: null, sum: null }])
    const text = source.pipe(Frame.select($ => ({ n: $.n.asString() })))
    expect(await run(Frame.collect(text))).toEqual([{ n: "9007199254740992" }, { n: "9007199254740993" }])
  })
})
