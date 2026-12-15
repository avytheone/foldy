import { expect, layer } from "@effect/vitest"
import { Effect } from "effect"
import { Agg, Columns, Frame, Rows, Series } from "@foldy/frame"

const arithmetic = { mode: "exact-rational", inputs: "binary64-exact" } as const

type Interval = { station: string; actual: number | null; planned: number }

const waiting = (rows: ReadonlyArray<Interval>) => Frame.fromRows(rows).pipe(
  Frame.requireValues("actual"),
  Rows.where($ => $.actual.gt(0).and($.planned.gt(0))),
  Frame.groupBy($ => ({ station: $.station })),
  Frame.summarize($ => ({
    actualWait: Agg.weightedMean($.actual, { weight: $.actual }).mul(0.5),
    plannedWait: Agg.weightedMean($.planned, { weight: $.planned }).mul(0.5),
  })),
  Columns.derive($ => ({ excess: $.actualWait.sub($.plannedWait) })),
  Columns.select($ => ({ station: $.station, excess: $.excess.toFloat64(), review: $.excess.gt(0.625) })),
  Rows.orderBy($ => [$.station.asc()]),
)

layer(Frame.local)("Exact aggregates", it => {
  it.effect("flags only buoy A when both differences round to the same value", () => Effect.gen(function*() {
    const rows = [
      { station: "A", actual: 3 - 2 ** -51, planned: 1 },
      { station: "A", actual: null, planned: 4 },
      { station: "A", actual: 9, planned: 7 },
      { station: "A", actual: 0, planned: 0 },
      { station: "A", actual: 3, planned: 1 },
      { station: "A", actual: 9, planned: 7 },
      { station: "B", actual: 3.25, planned: 2 },
    ]
    const plan = waiting(rows)
    const expected = [
      { station: "A", excess: 0.625, review: true },
      { station: "B", excess: 0.625, review: false },
    ]
    expect(yield* Frame.collect(plan.pipe(Frame.withArithmetic(arithmetic)))).toEqual(expected)
    expect(yield* Frame.collect(waiting(rows.toReversed()).pipe(Frame.withArithmetic(arithmetic)))).toEqual(expected)
    expect(yield* Frame.collect(plan)).toEqual([{ ...expected[0], review: false }, expected[1]])
  }))

  it.effect("uses exact counts and shares from previous groups in a new summary", () => Effect.gen(function*() {
    const large = 2 ** 53
    const report = Frame.fromRows([
      { group: "A", value: large, accepted: true },
      { group: "A", value: 1, accepted: false },
      { group: "A", value: null, accepted: false },
      { group: "A", value: null, accepted: null },
      { group: "B", value: -large, accepted: true },
      { group: "B", value: null, accepted: false },
    ]).pipe(
      Frame.groupBy($ => ({ group: $.group })),
      Frame.summarize($ => ({
        rows: Agg.count(),
        accepted: Agg.countWhere($.accepted),
        share: Agg.share($.accepted),
        total: Agg.sum($.value),
        mean: Agg.mean($.value),
      })),
      Frame.summarize($ => ({
        rows: Agg.sum($.rows).toFloat64(),
        accepted: Agg.sum($.accepted).toFloat64(),
        precise: Agg.countWhere($.mean.mul(2).sub(large).eq(1).and($.share.gt(1 / 3)).and($.share.lt(0.5))),
        balance: Agg.sum($.total).toFloat64(),
        meanBalance: Agg.mean($.total).toFloat64(),
        weightedKeepsUnit: Agg.weightedMean($.total, { weight: $.share }).mul(5).add(large).eq(2),
      })),
      Frame.withArithmetic(arithmetic),
    )
    expect(yield* Frame.collect(report)).toEqual([
      { rows: 6, accepted: 2, precise: 1, balance: 1, meanBalance: 0.5, weightedKeepsUnit: true },
    ])
  }))

  it.effect("distinguishes equally rounded numbers in extrema and both quantile methods", () => Effect.gen(function*() {
    const delta = 2 ** -53
    const report = Frame.fromRows([{ part: 1 }, { part: null }, { part: 0 }]).pipe(
      Columns.derive($ => ({ value: $.part.mul(delta).add(1) })),
      Frame.summarize($ => ({
        min: Agg.min($.value).sub(1).toFloat64(),
        max: Agg.max($.value).sub(1).toFloat64(),
        p0: Agg.quantile($.value, 0, { method: "linear" }).sub(1).toFloat64(),
        p1: Agg.quantile($.value, 1, { method: "nearestRank" }).sub(1).toFloat64(),
        nearest: Agg.quantile($.value, 0.5, { method: "nearestRank" }).sub(1).toFloat64(),
        linear: Agg.quantile($.value, 0.5, { method: "linear" }).sub(1).toFloat64(),
      })),
      Frame.withArithmetic(arithmetic),
    )
    expect(yield* Frame.collect(report)).toEqual([{ min: 0, max: delta, p0: 0, p1: delta, nearest: 0, linear: delta / 2 }])
  }))

  it.effect("places the exact binary value of p = 0.1 just beyond an integral rank", () => Effect.gen(function*() {
    const read = Frame.fromRows(Array.from({ length: 11 }, (_, i) => ({ value: 10 - i })))
    const ten = read.pipe(Rows.where($ => $.value.gt(0)))
    const rank = { method: "nearestRank", empty: "null" } as const
    const linear = { method: "linear" } as const
    const nearest = ten.pipe(Frame.summarize($ => ({ value: Agg.quantile($.value, 0.1, rank) })))
    const interpolated = read.pipe(Frame.summarize($ => ({ value: Agg.quantile($.value, 0.1, linear).sub(1).toFloat64() })))
    expect(yield* Frame.collect(nearest)).toEqual([{ value: 1 }])
    expect(yield* Frame.collect(nearest.pipe(Frame.withArithmetic(arithmetic)))).toEqual([{ value: 2 }])
    expect(yield* Frame.collect(interpolated.pipe(Frame.withArithmetic(arithmetic)))).toEqual([{ value: 2 ** -54 }])
    const series = Frame.series(ten.pipe(Frame.withArithmetic(arithmetic)), $ => $.value)
    expect(yield* Series.quantile(series, 0.1, rank)).toBe(2)
  }))

  it.effect("includes a positive weight below the smallest positive Float64", () => Effect.gen(function*() {
    const mean = (factor: number) => Frame.fromRows([
      { value: 18, weight: factor },
      { value: null, weight: -1 },
      { value: Infinity, weight: 0 },
      { value: 30, weight: null },
    ]).pipe(
      Frame.summarize($ => ({ value: Agg.weightedMean($.value, { weight: $.weight.div(2) }).toFloat64() })),
      Frame.withArithmetic(arithmetic),
    )
    expect(yield* Frame.collect(mean(Number.MIN_VALUE))).toEqual([{ value: 18 }])
    expect(yield* Frame.collect(mean(0))).toEqual([{ value: null }])
    expect(yield* Effect.flip(Frame.collect(mean(-Number.MIN_VALUE)))).toMatchObject({ _tag: "DataViolation", rule: "negative-weight" })
  }))

  it.effect("orders infinities and rejects interpolation across opposite infinities and NaN", () => Effect.gen(function*() {
    const input = Frame.fromRows([{ value: Infinity }, { value: 1 }, { value: -Infinity }])
    const ordered = input.pipe(Frame.summarize($ => ({
      min: Agg.min($.value),
      max: Agg.max($.value),
      lower: Agg.quantile($.value, 0.25, { method: "linear" }),
      upper: Agg.quantile($.value, 0.75, { method: "linear" }),
    })), Frame.withArithmetic(arithmetic))
    expect(yield* Frame.collect(ordered)).toEqual([{ min: -Infinity, max: Infinity, lower: -Infinity, upper: Infinity }])
    const unbounded = input.pipe(Rows.where($ => $.value.eq(1).eq(false)), Frame.summarize($ => ({
      midpoint: Agg.quantile($.value, 0.5, { method: "linear" }),
    })), Frame.withArithmetic(arithmetic))
    expect(yield* Effect.flip(Frame.collect(unbounded))).toMatchObject({ _tag: "DataViolation", rule: "indeterminate-quantile" })
    const nan = Frame.fromRows([{ value: NaN }]).pipe(Frame.summarize($ => ({
      endpoint: Agg.quantile($.value, 0, { method: "nearestRank" }),
    })), Frame.withArithmetic(arithmetic))
    expect(yield* Effect.flip(Frame.collect(nan))).toMatchObject({ _tag: "DataViolation", rule: "unordered-aggregate-input" })
  }))
})
