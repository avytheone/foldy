import type { Effect } from "effect"
import { nearestRankIndex } from "@foldy/frame/adapter"
import { calculation, probability, result, type StatsError } from "./error.ts"
import { checkDdof, moments, shapeOf, sortedQuantile } from "./internal/numbers.ts"
import { atLeast, type SampleSize, single, statistic } from "./internal/sample.ts"

export interface Description extends SampleSize {
  readonly mean: number
  readonly variance: number | null
  readonly stdDev: number | null
  readonly standardError: number | null
  readonly min: number
  readonly q1: number
  readonly median: number
  readonly q3: number
  readonly max: number
  readonly iqr: number
  /** Raw median absolute deviation, without normal scaling. */
  readonly mad: number
  /** Adjusted Fisher–Pearson skewness, or null for n < 3 or zero spread. */
  readonly skewness: number | null
  /** Bias-corrected Fisher excess, or null for n < 4 or zero spread. */
  readonly excessKurtosis: number | null
}

export interface DescribeOptions {
  /** Degrees of freedom subtracted from n in variance and standard deviation. Default 1. */
  readonly ddof?: number
}

export const describe = statistic("describe", single, ({ ddof = 1 }: DescribeOptions) => {
  checkDdof(ddof)
  return ({ data: { value }, n, dropped }): Description => {
    atLeast(n, 1, "describe")
    const totals = moments(value)
    const variance = totals.variance(ddof)
    if (variance !== null) result(variance, "Variance")
    const stdDev = totals.stdDev(ddof)
    const shape = shapeOf(value)
    value.sort((a, b) => a - b)
    const q1 = sortedQuantile(value, 0.25), median = sortedQuantile(value, 0.5), q3 = sortedQuantile(value, 0.75)
    const absolute = value.map(x => Math.abs(x - median)).sort((a, b) => a - b)
    return {
      n, dropped, mean: totals.mean()!, variance, stdDev,
      standardError: stdDev === null ? null : stdDev / Math.sqrt(n),
      min: value[0]!, q1, median, q3, max: value[n - 1]!, iqr: result(q3 - q1, "IQR"),
      mad: result(sortedQuantile(absolute, 0.5), "Median absolute deviation"),
      skewness: shape && n > 2 ? Math.sqrt(n * (n - 1)) / (n - 2) * shape.skewness : null,
      excessKurtosis: shape && n > 3 ? (n - 1) / ((n - 2) * (n - 3)) * ((n + 1) * shape.excessKurtosis + 6) : null,
    }
  }
})

export interface EmpiricalDistribution extends SampleSize {
  readonly cdf: (x: number) => number
  readonly survival: (x: number) => number
  /** Step inverse, returning a value actually present in the sample. */
  readonly quantile: (p: number) => Effect.Effect<number, StatsError>
}

export const empirical = statistic("empirical", single, () => ({ n, dropped, data: { value } }): EmpiricalDistribution => {
  atLeast(n, 1, "empirical")
  value.sort((a, b) => a - b)
  function countThrough(x: number) {
    if (Number.isNaN(x)) return NaN
    let lo = 0, hi = n
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (value[mid]! <= x) lo = mid + 1
      else hi = mid
    }
    return lo
  }
  return Object.freeze({
    n, dropped, cdf: (x: number) => countThrough(x) / n, survival: (x: number) => (n - countThrough(x)) / n,
    quantile: (p: number) => calculation(() => value[nearestRankIndex(n, probability(p, "p"))]!),
  })
})
