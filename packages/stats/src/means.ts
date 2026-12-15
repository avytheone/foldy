import { Float64Moments } from "@foldy/frame/adapter"
import { fail, finite, result } from "./error.ts"
import { type Alternative, type ConfidenceInterval, type ConfidenceOptions, confidenceOptions, interval, pValue, type TestResult } from "./internal/inference.ts"
import { moments } from "./internal/numbers.ts"
import { atLeast, independent, pair, type SampleSize, single, split, statistic } from "./internal/sample.ts"
import { tCdf, tQuantile } from "./internal/special.ts"

export interface TTestOptions extends ConfidenceOptions {
  /** Hypothesized mean or difference in the original measurement units, default 0. */
  readonly nullValue?: number
}
export interface IndependentTTestOptions extends TTestOptions {
  /** Welch uses a separate variance for each group. Defaults to Welch. */
  readonly variance?: "welch" | "pooled"
}
export interface TTestResult extends TestResult {
  readonly method: "one-sample" | "paired" | "welch" | "pooled"
  readonly alternative: Alternative
  readonly nullValue: number
  readonly estimate: number
  readonly standardError: number
  readonly df: number
  readonly confidenceInterval: ConfidenceInterval
  /** Standardized difference from the null, using the pooled SD for independent groups. */
  readonly cohensD: number
}

function prepare(options: TTestOptions) {
  const { alternative, level, tail } = confidenceOptions(options)
  const { nullValue = 0 } = options
  finite(nullValue, "nullValue")
  return (size: SampleSize, method: TTestResult["method"], estimate: number, difference: number,
    standardError: number, df: number, sd: number): TTestResult => {
    if (standardError === 0) fail("ConstantSample", "A t-test requires nonzero variation")
    result(standardError, "Standard error")
    const statistic = result(difference / standardError, "t statistic")
    const width = -tQuantile(df, tail) * standardError
    return {
      n: size.n, dropped: size.dropped, method, alternative, nullValue, estimate, standardError, df, statistic,
      pValue: pValue(statistic, alternative, t => tCdf(df, t)),
      confidenceInterval: interval(estimate, width, level, alternative),
      cohensD: result(difference / sd, "Cohen's d"),
    }
  }
}

function oneSample(options: TTestOptions, method: "one-sample" | "paired") {
  const calculate = prepare(options)
  const { nullValue = 0 } = options
  return (sample: Float64Moments, size: SampleSize) => {
    atLeast(size.n, 2, method + " t-test")
    const estimate = result(sample.mean()!, "Mean estimate")
    const sd = sample.stdDev()!
    return calculate(size, method, estimate, sample.difference(nullValue)!, sd / Math.sqrt(size.n), size.n - 1, sd)
  }
}

export const tTest = statistic("tTest", single, (options: TTestOptions) => {
  const analyze = oneSample(options, "one-sample")
  return sample => analyze(moments(sample.data.value), sample)
})

export const pairedTTest = statistic("pairedTTest", pair, (options: TTestOptions) => {
  const analyze = oneSample(options, "paired")
  return sample => {
    const { x, y } = sample.data
    const deltas = new Float64Moments()
    for (let i = 0; i < sample.n; i++) deltas.addDifference(x[i]!, y[i]!)
    return analyze(deltas, sample)
  }
})

export interface IndependentTTestResult extends TTestResult {
  readonly nTrue: number
  readonly nFalse: number
  readonly meanTrue: number
  readonly meanFalse: number
}

export const independentTTest = statistic("independentTTest", independent, (options: IndependentTTestOptions) => {
  const calculate = prepare(options)
  const { variance = "welch", nullValue = 0 } = options
  if (variance !== "welch" && variance !== "pooled") fail("InvalidArgument", 'variance must be "welch" or "pooled"')
  return (sample): IndependentTTestResult => {
    const [x, y] = split(sample.data.value, sample.data.group)
    const a = x.length, b = y.length
    atLeast(a, 2, "The true group")
    atLeast(b, 2, "The false group")
    const left = moments(x), right = moments(y)
    const sx = left.stdDev()!, sy = right.stdDev()!
    const estimate = result(left.difference(right)!, "Mean difference")
    const pooled = Math.hypot(sx * Math.sqrt((a - 1) / (a + b - 2)), sy * Math.sqrt((b - 1) / (a + b - 2)))
    const ax = sx / Math.sqrt(a), by = sy / Math.sqrt(b)
    const se = variance === "pooled" ? pooled * Math.sqrt(1 / a + 1 / b) : Math.hypot(ax, by)
    // Normalize first to avoid squaring very large variances in Welch–Satterthwaite.
    const df = variance === "pooled" || se === 0 ? a + b - 2 : 1 / ((ax / se) ** 4 / (a - 1) + (by / se) ** 4 / (b - 1))
    return {
      ...calculate(sample, variance, estimate, left.difference(right, nullValue)!, se, df, pooled),
      nTrue: a, nFalse: b, meanTrue: left.mean()!, meanFalse: right.mean()!,
    }
  }
})
