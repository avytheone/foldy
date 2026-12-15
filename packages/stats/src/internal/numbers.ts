import { Float64Moments, interpolateFinite } from "@foldy/frame/adapter"
import { fail, result } from "../error.ts"

/** Neumaier summation for terms already scaled into the finite range. */
export function sum(n: number, at: (i: number) => number): number {
  let total = 0, correction = 0
  for (let i = 0; i < n; i++) {
    const x = at(i)
    const next = total + x
    correction += Math.abs(total) >= Math.abs(x) ? (total - next) + x : (x - next) + total
    total = next
  }
  return total + correction
}
export const square = (x: number) => x * x
export const dot = (x: ArrayLike<number>, y: ArrayLike<number>) => sum(x.length, i => x[i]! * y[i]!)

export function moments(values: readonly number[]) {
  const totals = new Float64Moments()
  for (const x of values) totals.add(x)
  return totals
}

export function pairedMoments(x: readonly number[], y: readonly number[]) {
  const totals = new Float64Moments()
  for (let i = 0; i < x.length; i++) totals.add(x[i]!, y[i]!)
  return totals
}

export function sortedQuantile(sorted: readonly number[], p: number): number {
  const i = p * (sorted.length - 1), lo = Math.floor(i)
  return i === lo ? sorted[lo]! : interpolateFinite(sorted[lo]!, sorted[lo + 1]!, i - lo)
}

export function binaryUnit(values: readonly number[]) {
  let max = 0
  for (const x of values) max = Math.max(max, Math.abs(x))
  return max === 0 ? 1 : 2 ** Math.min(1023, Math.floor(Math.log2(max)))
}

// Center in scaled units after shifting to a nearby origin. Subtracting a
// rounded mean directly erases sub-ULP differences in a large-offset sample.
export function center(values: readonly number[], withMean = true) {
  const unit = binaryUnit(values)
  const origin = withMean ? values[0]! / unit : 0
  const offset = withMean ? sum(values.length, i => values[i]! / unit - origin) / values.length : 0
  const centered = values.map(x => x / unit - origin - offset)
  return { unit, origin, offset, centered }
}

/** Population standardized central moments, also used by Jarque–Bera. */
export function shapeOf(values: readonly number[]) {
  const n = values.length
  const { centered } = center(values)
  const sd = Math.sqrt(dot(centered, centered) / n)
  if (sd === 0) return null
  return {
    skewness: sum(n, i => (centered[i]! / sd) ** 3) / n,
    excessKurtosis: sum(n, i => (centered[i]! / sd) ** 4) / n - 3,
  }
}

export function checkDdof(ddof: number) {
  if (!Number.isSafeInteger(ddof) || ddof < 0) fail("InvalidArgument", "ddof must be a non-negative safe integer")
}

export function differences(x: readonly number[], y: readonly number[]) {
  return x.map((a, i) => result(a - y[i]!, "Pair difference"))
}

export function ranks(values: readonly number[]) {
  const indices = values.map((_, i) => i).sort((a, b) => values[a]! - values[b]!)
  const ranks = new Array<number>(values.length)
  const ties: number[] = []
  for (let i = 0; i < indices.length;) {
    let end = i + 1
    while (end < indices.length && values[indices[i]!] === values[indices[end]!]) end++
    if (end > i + 1) ties.push(end - i)
    const rank = (i + end + 1) / 2
    for (let j = i; j < end; j++) ranks[indices[j]!] = rank
    i = end
  }
  return { ranks, ties, indices }
}

export function tieAdjustment(ties: readonly number[]) {
  return sum(ties.length, i => ties[i]! ** 3 - ties[i]!)
}
