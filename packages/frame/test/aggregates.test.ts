import { expect, layer } from "@effect/vitest"
import { Effect } from "effect"
import { Agg, Frame, Rows, type QuantileOptions } from "@foldy/frame"

type Reading = {
  readonly measured: boolean | null
  readonly minutes: number | null
  readonly sequence: bigint | null
  readonly stop: string | null
}

const unknownReading: Reading = { measured: null, minutes: null, sequence: null, stop: null }
const summarize = (rows: ReadonlyArray<Reading>) => Frame.collect(Frame.fromRows(rows).pipe(
  Frame.summarize($ => ({
    arrivals: Agg.count(),
    confirmed: Agg.countWhere($.measured),
    share: Agg.share($.measured),
    total: Agg.sum($.minutes),
    mean: Agg.mean($.minutes),
    fastest: Agg.min($.minutes),
    slowest: Agg.max($.minutes),
    earliest: Agg.min($.sequence),
    latest: Agg.max($.sequence),
    firstStop: Agg.min($.stop),
    lastStop: Agg.max($.stop),
  })),
))

type WeightedReading = { readonly mean: number | null; readonly count: number | null }
const weightedMean = (rows: ReadonlyArray<WeightedReading>) => Frame.collect(Frame.fromRows(rows).pipe(
  Frame.summarize($ => ({ mean: Agg.weightedMean($.mean, { weight: $.count }) })),
))

layer(Frame.local)("Aggregates", it => {
  it.effect("uses known answers for shares, includes zero and preserves the types of extrema", () => Effect.gen(function*() {
    const rows = [
      { measured: true, minutes: 12, sequence: 9007199254740993n, stop: "Elm" },
      { measured: false, minutes: 0, sequence: 2n, stop: "Ash" },
      unknownReading,
    ]
    expect(yield* summarize(rows)).toEqual([{
      arrivals: 3, confirmed: 1, share: 0.5, total: 12, mean: 6, fastest: 0, slowest: 12,
      earliest: 2n, latest: 9007199254740993n, firstStop: "Ash", lastStop: "Elm",
    }])
  }))

  it.effect("returns zero counts and null statistics when nothing was measured", () => Effect.gen(function*() {
    const empty = {
      arrivals: 0, confirmed: 0, share: null, total: null, mean: null, fastest: null, slowest: null,
      earliest: null, latest: null, firstStop: null, lastStop: null,
    }
    expect(yield* summarize([])).toEqual([empty])
    expect(yield* summarize([unknownReading])).toEqual([{ ...empty, arrivals: 1 }])
  }))

  it.effect("selects observations by nearest rank and interpolates linearly, including endpoints", () => Effect.gen(function*() {
    const rows = [10, null, 20, 2, 4].map(minutes => ({ minutes }))
    const [thresholds] = yield* Frame.collect(Frame.fromRows(rows).pipe(Frame.summarize($ => ({
      nearest: Agg.quantile($.minutes, 0.9, { method: "nearestRank", empty: "null" }),
      linear: Agg.quantile($.minutes, 0.9, { method: "linear" }),
      nearestFirst: Agg.quantile($.minutes, 0, { method: "nearestRank" }),
      nearestLast: Agg.quantile($.minutes, 1, { method: "nearestRank" }),
      linearFirst: Agg.quantile($.minutes, 0, { method: "linear" }),
      linearLast: Agg.quantile($.minutes, 1, { method: "linear" }),
    }))))
    expect(thresholds).toMatchObject({ nearest: 20, nearestFirst: 2, nearestLast: 20, linearFirst: 2, linearLast: 20 })
    expect(thresholds?.linear).toBeCloseTo(17, 12)
    const missing = Frame.fromRows([{ minutes: null }]).pipe(Frame.summarize($ => ({
      nearest: Agg.quantile($.minutes, 0.5, { method: "nearestRank" }),
      linear: Agg.quantile($.minutes, 0.5, { method: "linear" }),
    })))
    expect(yield* Frame.collect(missing)).toEqual([{ nearest: null, linear: null }])
  }))

  it.effect("recomputes each threshold using only its own group on every run", () => Effect.gen(function*() {
    const rows = [{ line: "A", n: 7 }, { line: "B", n: 20 }, { line: "A", n: 3 }]
    const report = Frame.fromRows(rows).pipe(
      Frame.groupBy($ => ({ line: $.line })),
      Frame.summarize($ => ({ median: Agg.quantile($.n, 0.5, { method: "linear" }) })),
      Rows.orderBy($ => [$.line.asc()]),
    )
    const read = Frame.collect(report)
    const expected = [{ line: "A", median: 5 }, { line: "B", median: 20 }]
    expect(yield* read).toEqual(expected)
    expect(yield* read).toEqual(expected)
  }))

  it.effect("rejects invalid quantile options even on empty input", () => Effect.gen(function*() {
    const inputs: ReadonlyArray<readonly [number, QuantileOptions]> = [
      [-0.01, { method: "nearestRank" }], [1.01, { method: "linear" }], [NaN, { method: "linear" }],
      [Infinity, { method: "linear" }], [0.5, { method: "other" as QuantileOptions["method"] }],
      [0.5, { method: "linear", empty: "zero" as "null" }],
    ]
    for (const [p, options] of inputs) {
      const plan = Frame.fromRows<Reading>([]).pipe(Frame.summarize($ => ({ p: Agg.quantile($.minutes, p, options) })))
      expect((yield* Effect.flip(Frame.check(plan)))._tag).toBe("InvalidPlan")
      expect((yield* Effect.flip(Frame.preview(plan, { rows: 0 })))._tag).toBe("InvalidPlan")
    }
  }))

  it.effect("weights shift means by sample size and skips null or zero-weight pairs", () => Effect.gen(function*() {
    const skipped = [{ mean: null, count: -1 }, { mean: 20, count: null }, { mean: 100, count: 0 }]
    expect(yield* weightedMean([{ mean: 8, count: 2 }, { mean: 2, count: 8 }, ...skipped])).toEqual([{ mean: 3.2 }])
    expect(yield* weightedMean(skipped)).toEqual([{ mean: null }])
    expect((yield* Effect.flip(weightedMean([{ mean: 0, count: -1 }])))._tag).toBe("DataViolation")
  }))

  it.effect("rejects NaN in ordered aggregates", () => Effect.gen(function*() {
    const input = Frame.fromRows([{ minutes: 1 }, { minutes: NaN }])
    for (const plan of [
      input.pipe(Frame.summarize($ => ({ value: Agg.min($.minutes) }))),
      input.pipe(Frame.summarize($ => ({ value: Agg.max($.minutes) }))),
      input.pipe(Frame.summarize($ => ({ value: Agg.quantile($.minutes, 0.5, { method: "nearestRank" }) }))),
    ]) {
      expect((yield* Effect.flip(Frame.collect(plan)))._tag).toBe("DataViolation")
    }
  }))

  it.effect("orders infinities but rejects them in means and sums", () => Effect.gen(function*() {
    const input = Frame.fromRows([{ n: -Infinity }, { n: Infinity }])
    const ordered = input.pipe(Frame.summarize($ => ({
      min: Agg.min($.n),
      max: Agg.max($.n),
      rank: Agg.quantile($.n, 0.5, { method: "nearestRank" }),
    })))
    expect(yield* Frame.collect(ordered)).toEqual([{ min: -Infinity, max: Infinity, rank: -Infinity }])
    for (const plan of [
      input.pipe(Frame.summarize($ => ({ value: Agg.sum($.n) }))),
      input.pipe(Frame.summarize($ => ({ value: Agg.mean($.n) }))),
      input.pipe(Frame.summarize($ => ({ value: Agg.quantile($.n, 0.5, { method: "linear" }) }))),
    ]) {
      expect((yield* Effect.flip(Frame.collect(plan)))._tag).toBe("DataViolation")
    }
    expect((yield* Effect.flip(weightedMean([{ mean: 1, count: Infinity }])))._tag).toBe("DataViolation")
  }))

  it.effect("avoids intermediate overflow when the final sum or mean is finite", () => Effect.gen(function*() {
    const max = Number.MAX_VALUE
    const means = Frame.fromRows([{ n: max }, { n: max }]).pipe(Frame.summarize($ => ({ mean: Agg.mean($.n) })))
    expect(yield* Frame.collect(means)).toEqual([{ mean: max }])
    const sums = Frame.fromRows([{ n: max }, { n: max }, { n: -max }]).pipe(Frame.summarize($ => ({ total: Agg.sum($.n) })))
    expect(yield* Frame.collect(sums)).toEqual([{ total: max }])
    const quantiles = Frame.fromRows([{ n: -max }, { n: max }]).pipe(Frame.summarize($ => ({
      midpoint: Agg.quantile($.n, 0.5, { method: "linear" }),
      upperQuarter: Agg.quantile($.n, 0.75, { method: "linear" }),
    })))
    expect(yield* Frame.collect(quantiles)).toEqual([{ midpoint: 0, upperQuarter: max / 2 }])
  }))

  it.effect("preserves weighted contributions across overflow and tiny weight ratios", () => Effect.gen(function*() {
    const max = Number.MAX_VALUE
    expect(yield* weightedMean([{ mean: 1e155, count: 1e155 }, { mean: 0, count: 1e155 }])).toEqual([{ mean: 5e154 }])
    expect(yield* weightedMean([{ mean: -max, count: max }, { mean: max, count: max }])).toEqual([{ mean: 0 }])
    const cases = [
      { rows: [{ mean: 1e300, count: 1 }, { mean: 2, count: 1e300 }], mean: 3 },
      { rows: [{ mean: 0, count: max }, { mean: max, count: Number.MIN_VALUE }], mean: Number.MIN_VALUE },
    ]
    for (const { rows, mean } of cases) {
      expect(yield* weightedMean(rows)).toEqual([{ mean }])
      expect(yield* weightedMean(rows.toReversed())).toEqual([{ mean }])
    }
  }))
})
