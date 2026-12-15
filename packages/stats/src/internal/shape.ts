import { Effect } from "effect"
import { fail, result, StatsError } from "../error.ts"
import { moments, sum } from "./numbers.ts"
import { digammaGap, log1pmx, maxShape, minShape } from "./special.ts"

const outside = "The maximum likelihood shape lies outside [1e-8, 1e8]"

// Solve an increasing score with a bracket, never clipping an out-of-range fit.
function root(lower: number, upper: number, score: (x: number) => number) {
  if (score(lower) > 0 || score(upper) < 0) fail("NumericRange", outside)
  for (let i = 0; i < 128; i++) {
    const mid = lower + (upper - lower) / 2
    if (mid === lower || mid === upper) return mid
    const value = result(score(mid), "Likelihood score")
    if (value === 0) return mid
    if (value < 0) lower = mid
    else upper = mid
  }
  fail("NoConvergence", "Could not bracket the maximum likelihood shape")
}

export function gammaParameters(values: readonly number[]) {
  const mean = moments(values).mean()!
  // log(mean) - mean(log x) loses accuracy for nearly constant samples.
  // Subtract the linear term in x/mean - 1, whose mean is zero.
  const gap = sum(values.length, i => {
    const x = values[i]!, delta = (x - mean) / mean
    return delta < -0.5 ? Math.log(mean) - Math.log(x) + delta : -log1pmx(delta)
  }) / values.length
  const shape = root(minShape, maxShape, a => gap - digammaGap(a))
  return { family: "gamma", shape, rate: result(shape / mean, "Gamma rate") } as const
}

export function betaParameters(values: readonly number[]) {
  const n = values.length
  const x = sum(n, i => Math.log(values[i]!)) / n
  const y = sum(n, i => Math.log1p(-values[i]!)) / n
  // At a fixed concentration s = a + b, solve ψ(a) - ψ(s) = x for
  // a/s, then ψ(b) - ψ(s) = y for s. Solve the smaller side first so
  // 1 - a/s retains precision for data near either boundary.
  const small = Math.min(x, y), large = Math.max(x, y)
  function fraction(s: number) {
    const gap = digammaGap(s)
    return root(0, 1, r => r === 0 ? -Infinity : Math.log(r) + gap - digammaGap(r * s) - small)
  }
  const total = root(2 * minShape, 2 * maxShape, s => {
    const r = fraction(s)
    return Math.log1p(-r) + digammaGap(s) - digammaGap((1 - r) * s) - large
  })
  const a = total * fraction(total), b = total - a
  if (a < minShape || b < minShape || a > maxShape || b > maxShape) fail("NumericRange", outside)
  return { family: "beta", alpha: x < y ? a : b, beta: x < y ? b : a } as const
}

// Profile out scale. Center log times at their maximum so no x^k term
// can overflow, even during a trial Newton step far from the optimum.
export const weibullParameters = Effect.fnUntraced(function*(values: readonly number[]) {
  const n = values.length
  const max = values.reduce((a, b) => Math.max(a, b))
  const z = values.map(x => x > max / 2 ? Math.log1p((x - max) / max) : Math.log(x) - Math.log(max))
  const mean = sum(n, i => z[i]!) / n
  const w = new Float64Array(n)
  let lo = minShape, hi = maxShape
  let k = Math.min(hi, Math.max(lo, -1 / mean))
  for (let iteration = 0; iteration < 128; iteration++) {
    if (iteration > 0 && n >= 4096) yield* Effect.yieldNow
    for (let i = 0; i < n; i++) w[i] = Math.exp(k * z[i]!)
    const total = sum(n, i => w[i]!)
    const center = sum(n, i => w[i]! * z[i]!) / total
    const score = center - mean - 1 / k
    const derivative = 1 / (k * k) + sum(n, i => w[i]! * (z[i]! - center) ** 2) / total
    const delta = score / derivative
    if (Math.abs(delta) <= 32 * Number.EPSILON * k) {
      const scale = Math.exp(Math.log(max) + Math.log(total / n) / k)
      if (!(scale > 0 && Number.isFinite(scale))) {
        return yield* new StatsError({ reason: "NumericRange", message: "Weibull scale is outside the finite range" })
      }
      return { family: "weibull", shape: k, scale } as const
    }
    if (score > 0) hi = k
    else lo = k
    if (lo === hi) return yield* new StatsError({ reason: "NumericRange", message: outside })
    const step = k - delta
    k = step > lo && step < hi ? step : Math.sqrt(lo * hi)
  }
  return yield* new StatsError({ reason: "NoConvergence", message: "Weibull shape did not converge" })
})
