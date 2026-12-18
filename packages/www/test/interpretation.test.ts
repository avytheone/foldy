// Small counterexamples for the field descriptions in the public reference.
import assert from "node:assert/strict"
import test from "node:test"
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Distribution, Stats } from "@foldy/stats"

test("the reported count and standardized difference survive rounding in the displayed means", async () => {
  const calls = Frame.fromRows(Array.from({ length: 22 }, (_, i) => ({ ok: i < 15 })))
  const data = Frame.fromRows([1e16, 1e16, 1e16 + 2].map(value => ({ value })))
  const run = Effect.gen(function* () {
    const b = yield* Stats.binomialTest(calls, { success: $ => $.ok, probability: 0.5 })
    assert.equal(b.successes, 15)
    assert.notEqual(b.statistic * b.n, b.successes)
    const t = yield* Stats.tTest(data, { value: $ => $.value, nullValue: 1e16, alternative: "greater" })
    assert.equal(t.estimate, t.nullValue)
    assert.equal(t.statistic, 1)
    assert.ok(Math.abs(t.cohensD - 1 / Math.sqrt(3)) < 1e-14)
    assert.equal(t.confidenceInterval.upper, null)
  })
  await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))
})

test("exact ranks include ties in both tails, and a negative KS gap uses the left limit", async () => {
  const rows = Frame.fromRows([{ group: true, x: 2 }, { group: false, x: 1 }, { group: false, x: 1 }])
  const run = Effect.gen(function* () {
    const scores = []
    for (const alternative of ["less", "greater", "two-sided"] as const) {
      const result = yield* Stats.mannWhitney(rows, {
        group: $ => $.group, value: $ => $.x, alternative, method: "exact",
      })
      scores.push(result.pValue)
    }
    assert.deepEqual(scores, [1, 1 / 3, 2 / 3])
    const distribution = yield* Distribution.normal()
    const result = yield* Stats.kolmogorovSmirnov(Frame.fromRows([{ x: 1 }]), { value: $ => $.x, distribution })
    assert.equal(result.location, 1)
    assert.equal(result.sign, -1)
    assert.equal(result.statistic, distribution.cdf(1))
    const fisher = yield* Stats.fisherExact(rows, { success: $ => $.x.eq(2), group: $ => $.group })
    assert.equal(fisher.oddsRatio, Infinity)
    assert.equal(JSON.stringify(fisher.statistic), "null")
  })
  await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))
})

test("the same confidence level can concern a mean or an individual observation", async () => {
  const jobs = Frame.fromRows([1, 3, 2, 4].map((y, i) => ({ x: i + 1, y })))
  const run = Effect.gen(function* () {
    const fit = yield* Stats.ols(jobs, { response: $ => $.y, predictors: $ => ({ x: $.x }) })
    const predictors = { x: 1.5 }
    const a = yield* Stats.estimate(fit, { predictors })
    const b = yield* Stats.estimate(fit, { predictors, interval: "prediction" })
    assert.equal(a.estimate, b.estimate)
    assert.equal(a.confidenceInterval.level, b.confidenceInterval.level)
    assert.ok(a.confidenceInterval.lower! > b.confidenceInterval.lower!)
    assert.ok(a.confidenceInterval.upper! < b.confidenceInterval.upper!)
  })
  await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))
})

test("the backtest uses the full training window for MASE even if the model only uses its last value", async () => {
  const values = Frame.fromRows([100, 2, 4, 6, 8].map((value, i) => ({ day: i + 1, value })))
  const series = Forecast.series({
    requires: { day: Schema.Number, value: Schema.Number }, time: $ => $.day, value: $ => $.value,
  })
  const Last = Forecast.MovingAverage("last", { ...series, version: 1, window: 1 })
  const run = Effect.gen(function* () {
    const fit = yield* Last.fit(values)
    assert.equal(fit.n, 5)
    assert.equal(fit.parameters.level, 8)
    assert.equal(fit.residualStdError, null)
    const validation = yield* Last.backtest(values, { initial: 3, horizon: 2 })
    const [first] = yield* Frame.collect(validation.predictions)
    assert.equal(first?.trainSize, 3)
    assert.equal(first?.origin, 3)
    assert.equal(first?.error, 2)
    assert.equal(first?.scaledAbsoluteError, 2 / ((98 + 2) / 2))
    assert.equal(validation.metrics.coverage, null)
  })
  await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))
})
