import { fail } from "../error.ts"

/** Ticks computed as origin + i * step retain rounding error on the scale
 * of the origin when they cross zero. Never accept a duplicate or a gap. */
export function spaced(previous: number, current: number, step: number, origin: number) {
  const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(origin), Math.abs(current), Math.abs(previous), step)
  return current > previous && Math.abs(current - previous - step) <= Math.min(tolerance, step / 4)
}

/** The sample reader has already checked that both columns are complete and finite. */
export function orderedSeries(time: readonly number[], value: readonly number[], step: number) {
  const indices = time.map((_, i) => i).sort((a, b) => time[a]! - time[b]!)
  const keys = indices.map((index, i) => {
    const current = time[index]!
    if (i > 0) {
      const previous = time[indices[i - 1]!]!
      if (!spaced(previous, current, step, time[indices[0]!]!)) {
        fail("InvalidObservation", `Expected unique time keys spaced by ${step}. Found ${previous} then ${current}.`)
      }
    }
    return current
  })
  return { time: keys, value: indices.map(index => value[index]!) }
}
