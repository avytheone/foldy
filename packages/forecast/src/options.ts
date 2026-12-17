import type { ColumnSchemas, RequiredColumns } from "@foldy/frame/adapter"
import type { Column, Selector } from "@foldy/stats"
import { fail } from "@foldy/stats/adapter"

export interface SeriesOptions<C extends ColumnSchemas> {
  /** Already decoded training columns. A forecast needs no future rows. */
  readonly requires: C
  readonly time: Selector<RequiredColumns<C>, number>
  readonly value: Selector<RequiredColumns<C>, number>
  /** Spacing between consecutive numeric keys, default 1. */
  readonly step?: number
  /** Bound the projected input. Missing periods are always errors. */
  readonly maxRows?: number
}

type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>

/** Either role may be a numeric field or a selector over the declared columns. */
export type SeriesInput<
  C extends ColumnSchemas, Time extends Measurement<C> = Measurement<C>, Value extends Measurement<C> = Measurement<C>,
> = Omit<SeriesOptions<C>, "time" | "value"> & { readonly time: Time; readonly value: Value }

/** Keep callbacks callable and preserve individual fields for reuse outside the model. */
export interface SeriesBuilder {
  <const C extends ColumnSchemas>(options: SeriesOptions<C>): SeriesOptions<C>
  <const C extends ColumnSchemas, Time extends Measurement<C> = Measurement<C>, Value extends Measurement<C> = Measurement<C>>(
    options: SeriesInput<C, Time, Value>,
  ): SeriesInput<C, Time, Value>
}

export const series: SeriesBuilder = <S>(options: S) => options

export interface PredictOptions {
  /** Number of future rows. The first is one step after the last observation. */
  readonly horizon: number
  /** Central prediction interval, default 0.95. */
  readonly confidence?: number
}

export interface BacktestOptions extends PredictOptions {
  /** Observations available at the first forecast origin. */
  readonly initial: number
  /** Advance the forecast origin by this many observations, default 1. */
  readonly stride?: number
  /** Use only the most recent window observations. Omit for an expanding history. */
  readonly window?: number
  /** Lag of the training benchmark used to scale absolute errors, default 1. */
  readonly scalePeriod?: number
  /** Fail before fitting any folds if their combined output would exceed this bound. */
  readonly maxPredictions?: number
}

export interface SesOptions {
  /** Level smoothing weight. Omitted weights are fitted on the training data. */
  readonly alpha?: number
}
export interface HoltOptions extends SesOptions {
  /** Trend weight in Holt's component form (beta star). */
  readonly beta?: number
  /** Damping factor in (0, 1]. One continues the trend unchanged. */
  readonly damping?: number
}
export interface SeasonalOptions {
  /** Observations per cycle, at least two. */
  readonly period: number
}
export interface HoltWintersOptions extends HoltOptions, SeasonalOptions {
  /** Additive seasonal innovation weight, in [0, 1 - alpha]. */
  readonly gamma?: number
}
export interface ArimaOptions {
  /** Nonseasonal AR, differencing and MA orders. At most 12 AR and MA terms in total. */
  readonly order: readonly [p: number, d: 0 | 1 | 2, q: number]
  /** Fit an intercept on the differenced scale. Defaults to d === 0. */
  readonly constant?: boolean
}

export interface Methods {
  mean: {}
  naive: {}
  drift: {}
  movingAverage: { readonly window: number }
  seasonalNaive: SeasonalOptions
  ses: SesOptions
  holt: HoltOptions
  holtWinters: HoltWintersOptions
  arima: ArimaOptions
}

export type Method = keyof Methods
export type Specification = { [K in Method]: { readonly method: K } & Methods[K] }[Method]

export function count(value: number, name: string, minimum = 1) {
  if (!Number.isSafeInteger(value) || value < minimum || value > 0xffff_ffff) {
    fail("InvalidArgument", `${name} must be an integer from ${minimum} to 4294967295`)
  }
  return value
}

function weight(value: number | undefined, name: string) {
  if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1)) {
    fail("InvalidArgument", `${name} must be a number in [0, 1]`)
  }
  return value === undefined ? {} : { [name]: value }
}

// Only include settings that affect the fitted state, in a stable order for snapshots.
export function specification(input: Specification): Specification {
  const { method } = input
  switch (method) {
    case "mean": case "naive": case "drift": return { method }
    case "movingAverage": return { method, window: count(input.window, "window") }
    case "seasonalNaive": return { method, period: count(input.period, "period", 2) }
    case "ses": return { method, ...weight(input.alpha, "alpha") }
    case "holt": case "holtWinters": {
      const { alpha, beta, damping = 1 } = input
      if (!(Number.isFinite(damping) && damping > 0 && damping <= 1)) fail("InvalidArgument", "damping must be in (0, 1]")
      const trend = { ...weight(alpha, "alpha"), ...weight(beta, "beta"), damping }
      if (method === "holt") return { method, ...trend }
      const { period, gamma } = input
      const seasonal = weight(gamma, "gamma")
      if ((alpha ?? 0) + (gamma ?? 0) > 1) fail("InvalidArgument", "alpha + gamma must not exceed 1")
      return { method, ...trend, ...seasonal, period: count(period, "period", 2) }
    }
    case "arima": {
      if (!Array.isArray(input.order) || input.order.length !== 3) fail("InvalidArgument", "Expected order [p, d, q]")
      const [p, d, q] = input.order
      if (count(p, "p", 0) + count(q, "q", 0) > 12 || count(d, "d", 0) > 2) {
        fail("InvalidArgument", "ARIMA requires p + q <= 12 and d <= 2")
      }
      const { constant = d === 0 } = input
      if (typeof constant !== "boolean" || (d === 2 && constant)) fail("InvalidArgument", "A constant requires d = 0 or 1")
      return { method, order: [p, d, q], constant }
    }
  }
}

export function minimum(spec: Specification) {
  switch (spec.method) {
    case "mean": case "naive": return 1
    case "drift": case "ses": return 2
    case "holt": return 3
    case "seasonalNaive": return spec.period
    case "movingAverage": return spec.window
    case "holtWinters": return spec.period * 2 + 1
    case "arima": {
      const [p, d, q] = spec.order
      return d + p + (p + q + Number(spec.constant)) + 1
    }
  }
}
