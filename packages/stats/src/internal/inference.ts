import { fail, probability, result } from "../error.ts"
import type { SampleSize } from "./sample.ts"

export type Alternative = "two-sided" | "less" | "greater"

export interface TestOptions {
  readonly alternative?: Alternative
}

export interface ConfidenceOptions extends TestOptions {
  /** Coverage probability strictly between 0 and 1. Defaults to 0.95. */
  readonly confidence?: number
}

export interface ConfidenceInterval {
  readonly level: number
  /** Null represents an unbounded endpoint. */
  readonly lower: number | null
  readonly upper: number | null
}

export interface TestResult extends SampleSize {
  readonly statistic: number
  readonly pValue: number
}

export function checkAlternative(alternative: Alternative = "two-sided"): Alternative {
  if (alternative !== "two-sided" && alternative !== "less" && alternative !== "greater") {
    fail("InvalidArgument", 'alternative must be "two-sided", "less" or "greater"')
  }
  return alternative
}

export function confidenceOptions({ alternative, confidence = 0.95 }: ConfidenceOptions) {
  const direction = checkAlternative(alternative)
  const level = probability(confidence, "confidence", true)
  const tail = (1 - level) / (direction === "two-sided" ? 2 : 1)
  return { alternative: direction, level, tail }
}

/** Symmetric reference distribution. Use the small tail directly. */
export function pValue(statistic: number, alternative: Alternative, cdf: (x: number) => number) {
  const p = alternative === "two-sided" ? 2 * cdf(-Math.abs(statistic))
    : alternative === "less" ? cdf(statistic) : cdf(-statistic)
  return Math.min(1, result(p, "p-value"))
}

export function interval(
  center: number, width: number, level: number, alternative: Alternative = "two-sided",
): ConfidenceInterval {
  return {
    level,
    lower: alternative === "less" ? null : result(center - width, "Lower confidence limit"),
    upper: alternative === "greater" ? null : result(center + width, "Upper confidence limit"),
  }
}
