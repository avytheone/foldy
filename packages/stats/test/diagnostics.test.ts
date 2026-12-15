import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Distribution, Stats } from "@foldy/stats"
import { Effect } from "effect"
import { close, reference, rows, table } from "./fixtures.ts"

layer(Frame.local)("Distribution and series diagnostics", it => {
  it.effect("locates the greatest CDF gap, handles ties and matches the asymptotic SciPy result", () => Effect.gen(function*() {
    const distribution = yield* Distribution.normal({ mean: 10, stdDev: 3 })
    const test = yield* Stats.kolmogorovSmirnov(table, { value: $ => $.x, distribution })
    expect(test.ties).toBe(true)
    close([test.statistic, test.pValue, test.location, test.sign], reference.diagnostics.ks)
    const discrete = yield* Distribution.poisson({ rate: 10 })
    // @ts-expect-error The continuous reference distribution is part of the null.
    expect(yield* Effect.flip(Stats.kolmogorovSmirnov(table, { value: $ => $.x, distribution: discrete })))
      .toMatchObject({ reason: "InvalidArgument" })
  }))

  it.effect("matches unadjusted ACF, Yule–Walker PACF and Ljung–Box in statsmodels after ordering", () => Effect.gen(function*() {
    const timeSeries = Frame.fromRows(rows.map((row, i) => ({ day: i * 7, count: row.x })).toReversed())
    const { lags } = yield* timeSeries.pipe(Stats.autocorrelation({
      value: $ => $.count, time: $ => $.day, lags: 4, step: 7, modelDf: 1,
    }))
    expect(lags.map(l => l.lag)).toEqual([1, 2, 3, 4])
    close(lags.map(l => l.acf), reference.diagnostics.acf)
    close(lags.map(l => l.pacf), reference.diagnostics.pacf)
    close(lags.map(l => l.ljungBox), reference.diagnostics.q)
    close(lags.map(l => l.pValue), reference.diagnostics.p)
  }))

  it.effect("rejects duplicated, missing and irregular series keys", () => Effect.gen(function*() {
    for (const times of [[1, 1, 2, 3], [1, 2, 4, 5], [1, 2, null, 3]]) {
      const data = Frame.fromRows(times.map((time, i) => ({ time, count: i })))
      const error = yield* Effect.flip(Stats.autocorrelation(data, { value: $ => $.count, time: $ => $.time, lags: 1 }))
      expect(error).toMatchObject({ reason: "InvalidObservation" })
    }
    const tooMany = yield* Effect.flip(Stats.autocorrelation(table, { value: $ => $.y, time: $ => $.x, lags: rows.length }))
    expect(tooMany).toMatchObject({ reason: "InsufficientData" })
  }))
})
