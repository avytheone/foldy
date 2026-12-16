import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Effect } from "effect"
import { candidates, compare, lastCheck, schedule } from "../examples/backtest.ts"
import { Demand } from "../examples/components.ts"
import { sales } from "../examples/relay.ts"
import { close, options, table } from "./fixtures.ts"

const Last = Forecast.Naive("test/Last", options)
const small = table([2, 4, 3, 7, 5, 8, 7])

layer(Frame.local)("Rolling origins", it => {
  it.effect("scores each lead, scaled errors, interval coverage and totals using only complete folds", () => Effect.gen(function*() {
    const plan = { initial: 3, stride: 2, horizon: 2 }
    const report = yield* Forecast.backtest(small, Last, plan)
    expect(report.folds).toEqual(2)
    expect(report.metrics).toMatchObject({ n: 4, mae: 2.75, bias: 2.75, rmse: Math.sqrt(33 / 4), coverage: 0.75, intervals: 4 })
    expect(report.metrics.mase).toBeCloseTo((6 / 1.5 + 5 / 2.25) / 4, 12)
    expect(report.totalMetrics).toMatchObject({ n: 2, mae: 5.5, bias: 5.5 })
    expect(report.byHorizon).toMatchObject([{ horizon: 1, mae: 3.5, n: 2 }, { horizon: 2, mae: 2, n: 2 }])
    const rows = yield* Frame.collect(report.predictions)
    expect(rows.map(r => [r.origin, r.trainSize, r.horizon, r.time, r.prediction, r.actual, r.error])).toEqual([
      [3, 3, 1, 4, 3, 7, 4], [3, 3, 2, 5, 3, 5, 2], [5, 5, 1, 6, 5, 8, 3], [5, 5, 2, 7, 5, 7, 2],
    ])
    const totals = yield* Frame.collect(report.totals)
    expect(totals.map(t => [t.origin, t.startTime, t.endTime, t.prediction, t.actual, t.error])).toEqual([
      [3, 4, 5, 6, 12, 6], [5, 6, 7, 10, 15, 5],
    ])
    const sliding = yield* small.pipe(Forecast.backtest(Forecast.Mean("test/mean", options), { ...plan, window: 2 }))
    expect((yield* Frame.collect(sliding.predictions)).map(r => [r.trainSize, r.prediction])).toEqual([[2, 3.5], [2, 3.5], [2, 6], [2, 6]])
    const overlap = yield* Last.backtest(small, { initial: 2, horizon: 3 })
    expect(overlap.folds).toBe(3)
    expect((yield* Frame.collect(overlap.predictions)).filter(r => r.time === 5)).toHaveLength(3)
    const partial = yield* Last.backtest(small, { initial: 2, horizon: 2, stride: 2 })
    expect(partial.folds).toBe(2)
    expect((yield* Frame.collect(partial.predictions)).at(-1)?.time).toBe(6)
  }))

  it.effect("fits each fold from scratch, never tuning on held-out values or rereading the source", () => Effect.gen(function*() {
    const examples = sales.slice(0, 42)
    let reads = 0
    const input = Frame.fromEffect(Effect.sync(() => {
      reads++
      return [...examples].reverse()
    }))
    const task = Demand.backtest(input, schedule)
    expect(reads).toBe(0)
    const rows = yield* Frame.collect((yield* task).predictions)
    expect(reads).toBe(1)
    const changed = Frame.fromRows(examples.map(row => row.day > 28 ? { ...row, copies: 1e5 } : row))
    const after = yield* Frame.collect((yield* Demand.backtest(changed, schedule)).predictions)
    const first = yield* Demand.fit(Frame.fromRows(examples.slice(0, 28)))
    const direct = yield* Frame.collect(yield* first.predict(schedule))
    const numbers = (row: typeof direct[number]) => [row.time, row.prediction, row.lower, row.upper]
    expect(rows.slice(0, 7).map(numbers)).toEqual(direct.map(numbers))
    expect(after.slice(0, 7).map(numbers)).toEqual(direct.map(numbers))
    expect(after[0]!.actual).toBe(1e5)
    expect(after[7]!.prediction).not.toEqual(rows[7]!.prediction)
    expect(after[0]!.scaledAbsoluteError! / Math.abs(after[0]!.error)).toBeCloseTo(
      rows[0]!.scaledAbsoluteError! / Math.abs(rows[0]!.error), 12,
    )
  }))

  it.effect("leaves undefined scaling and unavailable intervals visible", () => Effect.gen(function*() {
    const flat = yield* Last.backtest(table([0, 0, 0, 2, 3]), { initial: 2, horizon: 1 })
    expect(flat.metrics.mase).toBeNull()
    expect(flat.byHorizon[0]!.mase).toBeNull()
    expect(flat.metrics.mae).toBe(1)
    const first = yield* Last.backtest(small, { initial: 1, horizon: 6, scalePeriod: 7 })
    expect(first.metrics).toMatchObject({ intervals: 0, coverage: null, mase: null })
    expect(first.totalMetrics.coverage).toBeNull()
  }))

  it.effect("scales each origin by exactly its training pairs across overlapping and disjoint windows", () => Effect.gen(function*() {
    const values = sales.map(row => row.copies)
    for (const stride of [1, 3, 10, 25]) {
      for (const window of [undefined, 12]) {
        const report = yield* Last.backtest(table(values), {
          initial: 14, horizon: 2, stride, scalePeriod: 7, ...(window ? { window } : {}),
        })
        for (const row of yield* Frame.collect(report.predictions)) {
          const history = values.slice(row.origin - row.trainSize, row.origin)
          const errors = history.slice(7).map((v, i) => Math.abs(v - history[i]!))
          const mean = errors.reduce((a, b) => a + b) / errors.length
          expect(row.scaledAbsoluteError).toEqual(mean ? Math.abs(row.error) / mean : null)
        }
      }
    }
  }))

  it.effect("checks the schedule before acquisition and the output limit before fitting any folds", () => Effect.gen(function*() {
    let reads = 0
    const input = Frame.fromEffect(Effect.sync(() => {
      reads++
      return sales
    }))
    for (const change of [
      { initial: 0 }, { initial: 14 }, { window: 29 }, { window: 1 }, { stride: 0 }, { stride: 1.5 },
      { scalePeriod: 0 }, { maxPredictions: 0 }, { horizon: -1 }, { confidence: 1 },
    ]) {
      expect(yield* Effect.flip(Demand.backtest(input, { ...schedule, ...change }))).toMatchObject({ reason: "InvalidArgument" })
    }
    expect(reads).toBe(0)
    expect(yield* Effect.flip(Demand.backtest(input, { ...schedule, maxPredictions: 55 }))).toMatchObject({ reason: "InvalidArgument" })
    expect(reads).toBe(1)
    expect(yield* Effect.flip(Last.backtest(small, schedule))).toMatchObject({ reason: "InsufficientData" })
  }))

  it.effect("keeps the Side B ranking separate from week twelve", () => Effect.gen(function*() {
    const scores = yield* compare
    expect(scores.map(s => s.name)).toEqual(Object.keys(candidates))
    expect(scores.every(s => s.n === 49)).toBe(true)
    const weekly = scores.toSorted((a, b) => a.weeklyMae - b.weeklyMae)[0]!
    const daily = scores.toSorted((a, b) => a.mae - b.mae)[0]!
    expect(weekly.name).toBe("arima")
    expect(daily.name).toBe("holtWinters")
    close([weekly.weeklyMae, weekly.mae, weekly.coverage], [0.865520, 1.571846, 40 / 49], 5)
    close([daily.weeklyMae, daily.mae, daily.coverage], [1.100749, 0.645439, 35 / 49], 5)
    const holdout = yield* lastCheck
    expect(holdout.daily.metrics.mae).toBeCloseTo(0.313307, 6)
    for (const [report, estimate] of [[holdout.weekly, 35.804], [holdout.daily, 37.813]] as const) {
      expect(report.folds).toBe(1)
      const [week] = yield* Frame.collect(report.totals)
      expect(week).toMatchObject({ origin: 77, actual: 38, trainSize: 77 })
      expect(week!.prediction).toBeCloseTo(estimate, 3)
    }
  }))

  it.effect("finds the slow-level, fast-trend solution and exposes the Saturday misses", () => Effect.gen(function*() {
    // Independent optimization of the statsmodels innovations, conditioning on
    // two full weeks and allowing the trend weight to reach its upper bound.
    const training = Frame.fromRows(sales.slice(0, 77))
    for (const [n, sse, forecast] of [[63, 24.41237901, 34.850692], [70, 28.31416180, 37.120346]] as const) {
      const fit = yield* Demand.fit(training.pipe(Frame.limit(n)))
      expect(fit.residualStdError! ** 2 * (n - 14)).toBeCloseTo(sse, 7)
      expect((yield* fit.total(schedule)).prediction).toBeCloseTo(forecast, 5)
    }
    const weekly = yield* candidates.arima.backtest(training, schedule)
    const daily = yield* Demand.backtest(training, schedule)
    expect(weekly.byHorizon[5]!.coverage).toBe(0)
    expect(weekly.byHorizon[5]!.mae).toBeCloseTo(3.95, 2)
    expect(daily.byHorizon[5]!.mae).toBeCloseTo(0.91, 2)
  }))
})
