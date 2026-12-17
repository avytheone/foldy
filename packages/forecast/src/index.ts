import type { Frame } from "@foldy/frame"
import { type Analysis, Stats } from "@foldy/stats"
import type { Trained } from "./internal/state.ts"
import { backtest } from "./backtest.ts"
import { model } from "./models.ts"
import { series } from "./options.ts"

export type { Accuracy, Backtest, BacktestMethod, CheckedPrediction, CheckedTotal, ErrorMetrics } from "./backtest.ts"
export type { FittedForecast, ForecastConstructor, ForecastModel } from "./models.ts"
export type {
  ArimaOptions, BacktestOptions, HoltOptions, HoltWintersOptions, Method, PredictOptions, SeasonalOptions,
  SeriesBuilder, SeriesInput, SeriesOptions, SesOptions,
} from "./options.ts"
export type { ForecastTotal, Prediction } from "./predict.ts"
export type { ForecastSnapshot } from "./internal/snapshot.ts"
export type { Parameters } from "./internal/state.ts"

interface Trainable<A extends object, M extends Trained> {
  readonly fit: <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
}

export interface FitMethod {
  <A extends object, M extends Trained>(model: Trainable<A, M>): <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
  <A extends object, M extends Trained, E, R>(frame: Frame<A, E, R>, model: Trainable<A, M>): Analysis<M, E, R>
}

const fit: FitMethod = Stats.fit

export const Forecast = {
  /** Share typed time and value fields or selectors between competing methods. */
  series,
  /** Forecast the mean of all observations. */
  Mean: model("mean"),
  /** Repeat the most recent value. */
  Naive: model("naive"),
  /** Extend the average change from first to last. */
  Drift: model("drift"),
  /** Hold the average of a trailing window fixed over the forecast horizon. */
  MovingAverage: model("movingAverage"),
  /** Repeat the last complete cycle, starting with its oldest observation. */
  SeasonalNaive: model("seasonalNaive"),
  /** Simple exponential smoothing of the level. */
  Ses: model("ses"),
  /** Smooth both level and trend, with optional damping. */
  Holt: model("holt"),
  /** Additive level, optionally damped trend and seasonal effects. */
  HoltWinters: model("holtWinters"),
  /** Nonseasonal ARIMA(p,d,q), fitted by conditional least squares. */
  Arima: model("arima"),
  /** Fit a declaration directly or in a frame pipeline. */
  fit,
  /** Refit at each origin and measure errors on the following observations. */
  backtest,
} as const
