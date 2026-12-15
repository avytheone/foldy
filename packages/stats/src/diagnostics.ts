import { Effect } from "effect"
import type { ContinuousDistribution } from "./distribution.ts"
import { calculation, fail, result, StatsError } from "./error.ts"
import type { TestResult } from "./internal/inference.ts"
import { center, dot, sum } from "./internal/numbers.ts"
import { atLeast, effectStatistic, type SampleSize, single, statistic } from "./internal/sample.ts"
import { gammaRatio } from "./internal/special.ts"

export interface KolmogorovSmirnovOptions {
  /** A continuous null law with parameters specified independently of this sample. */
  readonly distribution: ContinuousDistribution
}
export interface KolmogorovSmirnovResult extends TestResult {
  readonly method: "asymptotic"
  /** Observed value at the largest CDF gap. */
  readonly location: number
  readonly sign: 1 | -1
  readonly ties: boolean
}

// The two equivalent series for the limiting two-sided Kolmogorov law
// converge on opposite ends. Avoid alternating large terms near zero.
function kolmogorovTail(z: number) {
  if (z <= 0) return 1
  if (z < 0.82) {
    const exponent = -(Math.PI ** 2) / (8 * z * z)
    return 1 - Math.sqrt(2 * Math.PI) / z * sum(6, i => Math.exp(exponent * (2 * i + 1) ** 2))
  }
  return 2 * sum(8, i => (i % 2 === 0 ? 1 : -1) * Math.exp(-2 * ((i + 1) * z) ** 2))
}

export const kolmogorovSmirnov = statistic("kolmogorovSmirnov", single, ({ distribution }: KolmogorovSmirnovOptions) => {
  if (distribution?.kind !== "continuous") fail("InvalidArgument", "The one-sample KS test requires a continuous distribution")
  return ({ n, dropped, data: { value } }): KolmogorovSmirnovResult => {
    atLeast(n, 1, "Kolmogorov–Smirnov")
    value.sort((a, b) => a - b)
    let statistic = 0, location = value[0]!, sign: 1 | -1 = 1, ties = false
    for (let i = 0; i < n; i++) {
      const x = value[i]!
      if (i > 0 && value[i - 1] === x) ties = true
      const theoretical = result(distribution.cdf(x), "Null probability")
      const plus = (i + 1) / n - theoretical, minus = theoretical - i / n
      if (plus > statistic) { statistic = plus; location = x; sign = 1 }
      if (minus > statistic) { statistic = minus; location = x; sign = -1 }
    }
    return { n, dropped, statistic, method: "asymptotic", location, sign, ties, pValue: kolmogorovTail(Math.sqrt(n) * statistic) }
  }
})

export interface AutocorrelationOptions {
  /** Highest positive lag to return. */
  readonly lags: number
  /** Degrees of freedom consumed by a fitted time-series model. Defaults to zero. */
  readonly modelDf?: number
  /** Distance between consecutive numeric time keys. Defaults to one. */
  readonly step?: number
  /** Dropping gaps changes lag semantics, so this method always requires complete rows. */
  readonly missing?: "fail"
}
export interface LagDiagnostic {
  readonly lag: number
  readonly acf: number
  readonly pacf: number
  /** Cumulative Ljung–Box Q through this lag. */
  readonly ljungBox: number
  readonly df: number
  readonly pValue: number | null
}
export interface Autocorrelation extends SampleSize {
  readonly step: number
  readonly lags: readonly LagDiagnostic[]
}

export const autocorrelation = effectStatistic("autocorrelation", { time: "number", value: "number" },
  ({ lags, modelDf = 0, step = 1, missing = "fail" }: AutocorrelationOptions) => {
    if (!Number.isSafeInteger(lags) || lags < 1) fail("InvalidArgument", "lags must be a positive safe integer")
    if (!Number.isSafeInteger(modelDf) || modelDf < 0) fail("InvalidArgument", "modelDf must be a nonnegative safe integer")
    if (!(Number.isFinite(step) && step > 0)) fail("InvalidArgument", "step must be finite and positive")
    if (missing !== "fail") fail("InvalidArgument", "Autocorrelation cannot drop missing periods")
    return sample => Effect.gen(function*(): Effect.fn.Return<Autocorrelation, StatsError> {
      const { n, dropped, data: { time, value } } = sample
      const values = yield* calculation(() => {
        if (dropped) fail("InvalidObservation", "Autocorrelation requires complete time and value columns")
        atLeast(n, lags + 1, "Autocorrelation")
        const indices = time.map((_, i) => i).sort((a, b) => time[a]! - time[b]!)
        const sorted = indices.map((index, i) => {
          if (i > 0) {
            const previous = time[indices[i - 1]!]!, current = time[index]!
            const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(current), Math.abs(previous), step)
            if (previous === current || Math.abs(current - previous - step) > Math.min(tolerance, step / 4)) {
              fail("InvalidObservation", `Expected unique time keys spaced by ${step}. Found ${previous} then ${current}.`)
            }
          }
          return value[index]!
        })
        return center(sorted).centered
      })
      const squares = dot(values, values)
      if (squares === 0) return yield* new StatsError({ reason: "ConstantSample", message: "Autocorrelation requires variation" })
      const diagnostics: LagDiagnostic[] = []
      const correlations = [1]
      let coefficients: number[] = [], variance = 1, q = 0, work = 0
      for (let k = 1; k <= lags; k++) {
        work += n
        if (work > 65536) { yield* Effect.yieldNow; work = 0 }
        const acf = sum(n - k, i => values[i]! * values[i + k]!) / squares
        correlations.push(acf)
        // Levinson–Durbin recursion for the Yule–Walker coefficients with
        // unadjusted autocovariances (denominator n for every lag).
        const pacf = (acf - sum(k - 1, i => coefficients[i]! * correlations[k - i - 1]!)) / variance
        coefficients = coefficients.map((v, i) => v - pacf * coefficients[k - i - 2]!)
        coefficients.push(pacf)
        variance *= 1 - pacf ** 2
        if (!(variance > 0)) return yield* new StatsError({ reason: "NumericRange", message: `Unstable PACF at lag ${k}` })
        q += n * (n + 2) * acf ** 2 / (n - k)
        const df = k - modelDf
        diagnostics.push({ lag: k, acf, pacf, ljungBox: q, df, pValue: df <= 0 ? null : gammaRatio(df / 2, q / 2, true) })
      }
      return { n, dropped, step, lags: diagnostics }
    })
  },
)
