import type { Effect } from "effect"
import { dual } from "effect/Function"
import { calculation, fail, probability, type StatsError } from "./error.ts"
import { sum } from "./internal/numbers.ts"

export interface AdjustmentOptions {
  readonly method: "bonferroni" | "holm" | "benjamini-hochberg" | "benjamini-yekutieli"
}

type Adjusted = Effect.Effect<ReadonlyArray<number>, StatsError>

/** Return adjusted p-values in the original order, without mutating the family. */
export const adjustPValues: {
  (options: AdjustmentOptions): (values: readonly number[]) => Adjusted
  (values: readonly number[], options: AdjustmentOptions): Adjusted
} = dual(2, (values: readonly number[], options: AdjustmentOptions) => calculation(() => {
  const method = options?.method
  if (!Array.isArray(values)) fail("InvalidArgument", "Expected an array of p-values")
  const n = values.length
  const indices = Array.from({ length: n }, (_, i) => {
    probability(values[i]!, `p-value ${i + 1}`)
    return i
  })
  if (method === "bonferroni") return values.map(p => Math.min(1, n * p))
  indices.sort((a, b) => values[a]! - values[b]!)
  const adjusted = new Array<number>(n)
  if (method === "holm") {
    let high = 0
    for (let i = 0; i < n; i++) {
      const k = indices[i]!
      high = Math.max(high, (n - i) * values[k]!)
      adjusted[k] = Math.min(1, high)
    }
  } else {
    if (method !== "benjamini-hochberg" && method !== "benjamini-yekutieli") fail("InvalidArgument", "Unknown p-value adjustment")
    const factor = method === "benjamini-hochberg" ? n : n * sum(n, i => 1 / (i + 1))
    let low = 1
    for (let i = n - 1; i >= 0; i--) {
      const k = indices[i]!
      low = Math.min(low, factor * values[k]! / (i + 1))
      adjusted[k] = low
    }
  }
  return adjusted
}))
