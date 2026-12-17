import { Frame } from "@foldy/frame"
import { floatUnits, Float64Moments, fromUnits } from "@foldy/frame/adapter"
import type { Analysis } from "@foldy/stats"
import { atLeast, calculation, fail, result } from "@foldy/stats/adapter"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { count, minimum, type BacktestOptions, type Specification } from "./options.ts"
import { type ForecastTotal, type Prediction, request, simulate } from "./predict.ts"
import type { History } from "./internal/series.ts"
import { Squares } from "./internal/numbers.ts"
import { train } from "./internal/train.ts"

interface Checked {
  /** Time of the last row used for training. */
  readonly origin: number
  readonly trainSize: number
  readonly actual: number
  /** Actual minus prediction. A positive error means the forecast was low. */
  readonly error: number
}

export interface CheckedTotal extends ForecastTotal, Checked {}
export interface CheckedPrediction extends Prediction, Checked {
  readonly scaledAbsoluteError: number | null
}

export interface ErrorMetrics {
  readonly n: number
  readonly mae: number
  readonly rmse: number
  readonly bias: number
  readonly intervals: number
  /** Fraction of available intervals containing the observation. */
  readonly coverage: number | null
}

export interface Accuracy extends ErrorMetrics {
  /** Null if any training window has undefined or zero benchmark error. */
  readonly mase: number | null
}

export interface Backtest {
  readonly folds: number
  readonly metrics: Accuracy
  readonly totalMetrics: ErrorMetrics
  /** One sum per forecast origin. */
  readonly totals: Frame<CheckedTotal>
  readonly byHorizon: readonly (Accuracy & { readonly horizon: number })[]
  /** One local row per origin and horizon, even when targets overlap. */
  readonly predictions: Frame<CheckedPrediction>
}

export interface Testable<A extends object> {
  readonly backtest: <E, R>(frame: Frame<A, E, R>, options: BacktestOptions) => Analysis<Backtest, E, R>
}

export interface BacktestMethod {
  <A extends object>(model: Testable<A>, options: BacktestOptions): <E, R>(frame: Frame<A, E, R>) => Analysis<Backtest, E, R>
  <A extends object, E, R>(frame: Frame<A, E, R>, model: Testable<A>, options: BacktestOptions): Analysis<Backtest, E, R>
}

export const backtest: BacktestMethod = dual(3, <A extends object, E, R>(frame: Frame<A, E, R>, model: Testable<A>, options: BacktestOptions) =>
  model.backtest(frame, options))

function score() {
  const signed = new Float64Moments(), absolute = new Float64Moments()
  const squares = new Squares()
  let intervals = 0, hits = 0
  return {
    add({ actual, lower, upper, error }: CheckedTotal | CheckedPrediction) {
      signed.add(error)
      absolute.add(Math.abs(error))
      squares.add(error)
      if (lower !== null && upper !== null) {
        intervals++
        if (lower <= actual && actual <= upper) hits++
      }
    },
    finish(): ErrorMetrics {
      const n = signed.count
      return {
        n, mae: absolute.mean()!, rmse: squares.root(n), bias: signed.mean()!,
        intervals, coverage: intervals ? hits / intervals : null,
      }
    },
  }
}

function scaledScore() {
  const metrics = score(), scaled = new Float64Moments()
  return {
    add(row: CheckedPrediction) {
      metrics.add(row)
      if (row.scaledAbsoluteError !== null) scaled.add(row.scaledAbsoluteError)
    },
    finish(): Accuracy {
      const report = metrics.finish()
      return { ...report, mase: scaled.count === report.n ? scaled.mean() : null }
    },
  }
}

// The MASE denominator uses only pairs in the current training window.
// Update the sum in exact units as the window advances, so overlapping
// windows neither rescan their shared history nor accumulate rounding error.
function trainingScale(values: readonly number[], lag: number) {
  let left = 0, right = 0, units = 0n
  function gap(i: number) {
    const delta = floatUnits(values[i]!) - floatUnits(values[i - lag]!)
    return delta < 0n ? -delta : delta
  }
  return (start: number, end: number) => {
    const first = start + lag
    if (first >= end) return null
    if (first >= right) {
      units = 0n
      left = right = first
    }
    while (left < first) units -= gap(left++)
    while (right < end) units += gap(right++)
    const scale = result(fromUnits(units, BigInt(end - first)), "Scaling error")
    return scale === 0 ? null : scale
  }
}

export const evaluate = Effect.fn("Forecast.backtest")(function*<E, R>(
  input: Effect.Effect<History, E, R>, spec: Specification, step: number, options: BacktestOptions,
) {
  const settings = yield* request(options)
  const { horizon } = settings
  const { initial, stride, window, scalePeriod, maxPredictions } = yield* calculation(() => {
    const { initial, stride = 1, window, scalePeriod = 1, maxPredictions = 0xffff_ffff } = options
    count(initial, "initial", minimum(spec))
    count(stride, "stride")
    count(scalePeriod, "scalePeriod")
    count(maxPredictions, "maxPredictions")
    if (window !== undefined && count(window, "window", minimum(spec)) > initial) {
      fail("InvalidArgument", "window must not exceed initial")
    }
    return { initial, stride, window, scalePeriod, maxPredictions }
  })
  const { time, value } = yield* input
  const folds = yield* calculation(() => {
    atLeast(value.length, initial + horizon, "Backtesting")
    const folds = Math.floor((value.length - initial - horizon) / stride) + 1
    if (folds * horizon > maxPredictions) fail("InvalidArgument", "Backtest output would exceed maxPredictions")
    return folds
  })
  const overall = scaledScore(), byHorizon = Array.from({ length: horizon }, scaledScore), aggregate = score()
  const checked: CheckedPrediction[] = [], totals: CheckedTotal[] = []
  const scaleOf = trainingScale(value, scalePeriod)
  for (let i = 0; i < folds; i++) {
    if (i % 16 === 15) yield* Effect.yieldNow
    const end = initial + i * stride, origin = time[end - 1]!
    // Only this slice enters estimation, including tuning and the MASE denominator.
    const start = window === undefined ? 0 : end - window
    const history = value.slice(start, end)
    const fit = yield* train(history, origin, step, spec)
    const { rows, total } = yield* simulate(fit, settings, "both")
    yield* calculation(() => {
      const scale = scaleOf(start, end)
      let actualUnits = 0n
      rows.forEach((point, j) => {
        const actual = value[end + j]!
        actualUnits += floatUnits(actual)
        const error = result(actual - point.prediction, "Backtest error")
        const scaledAbsoluteError = scale === null ? null : result(Math.abs(error) / scale, "Scaled error")
        const row = { ...point, time: time[end + j]!, actual, error, origin, trainSize: history.length, scaledAbsoluteError }
        checked.push(row)
        overall.add(row)
        byHorizon[j]!.add(row)
      })
      const actual = result(fromUnits(actualUnits, 1n), "Actual total")
      const error = result(actual - total!.prediction, "Total error")
      const row = { ...total!, startTime: time[end]!, endTime: time[end + horizon - 1]!, actual, error, origin, trainSize: history.length }
      totals.push(row)
      aggregate.add(row)
    })
  }
  return yield* calculation((): Backtest => ({
    folds, metrics: overall.finish(), byHorizon: byHorizon.map((s, j) => ({ horizon: j + 1, ...s.finish() })),
    predictions: Frame.fromRows(checked), totals: Frame.fromRows(totals), totalMetrics: aggregate.finish(),
  }))
})
