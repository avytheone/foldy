import { calculation, result, sum } from "@foldy/stats/adapter"
import { Effect } from "effect"
import type { Specification } from "../options.ts"
import type { Estimate } from "./state.ts"
import { normalize } from "./numbers.ts"
import { minimize } from "./optimize.ts"

type Smoothing = Extract<Specification, { method: "ses" | "holt" | "holtWinters" }>

function initial(y: readonly number[], spec: Smoothing) {
  if (spec.method === "ses") return { start: 1, level: y[0]!, slope: 0, season: [] }
  if (spec.method === "holt") return { start: 2, level: y[1]!, slope: y[1]! - y[0]!, season: [] }
  // Estimate the trend across two complete cycles. Remove the within-cycle
  // slope before averaging the deviations for each position in the cycle.
  const m = spec.period
  const a = sum(m, i => y[i]!) / m, b = sum(m, i => y[m + i]!) / m
  const slope = (b - a) / m, middle = (m - 1) / 2
  const season = Array.from({ length: m }, (_, i) =>
    ((y[i]! - a) + (y[i + m]! - b)) / 2 - slope * (i - middle))
  return { start: 2 * m, level: b + middle * slope, slope, season }
}

export const smooth = Effect.fnUntraced(function*(values: readonly number[], spec: Smoothing) {
  const { unit, origin, y } = normalize(values, true)
  const { method } = spec
  const seed = initial(y, spec)
  const m = seed.season.length
  const damping = method === "ses" ? 1 : spec.damping!
  const fixedBeta = method === "ses" ? 0 : spec.beta
  const fixedGamma = method === "holtWinters" ? spec.gamma : 0
  const fixed = [spec.alpha, fixedBeta, fixedGamma]

  function filter(x: readonly number[]) {
    let index = 0
    const alpha = spec.alpha ?? x[index++]! * (1 - (fixedGamma ?? 0))
    const beta = fixedBeta ?? x[index++]!
    const gamma = fixedGamma ?? x[index]! * (1 - alpha)
    let { level, slope } = seed
    const season = seed.season.slice()
    let sse = 0
    for (let t = seed.start; t < y.length; t++) {
      const base = level + damping * slope
      const error = y[t]! - (base + (m ? season[t % m]! : 0))
      sse += error * error
      level = base + alpha * error
      slope = damping * slope + alpha * beta * error
      if (m) season[t % m]! += gamma * error
    }
    return { alpha, beta, gamma, level, slope, season, sse }
  }

  // A slow level with a fast trend can have a separate, narrow minimum
  // near alpha = 0. Include asymmetric starts at both trend boundaries.
  const starts = [
    [0.2, 0.2, 0.2], [0.75, 0.75, 0.75],
    [1 / y.length, 1, 0.25], [0.5, 0, 0.5],
  ].map(start => start.filter((_, i) => fixed[i] === undefined))
  const weights = yield* minimize(x => filter(x).sse, starts)
  return yield* calculation((): Estimate => {
    const fit = filter(weights)
    const { alpha, beta, gamma } = fit
    const level = result((fit.level + origin) * unit, "Level")
    const residualStdError = result(Math.sqrt(fit.sse / (y.length - seed.start)) * unit, "Innovation scale")
    if (method === "ses") return { parameters: { method, alpha, level }, residualStdError }
    const slope = result(fit.slope * unit, "Slope")
    const trend = { alpha, beta, damping, level, slope }
    if (method === "holt") return { parameters: { method, ...trend }, residualStdError }
    // Rotate once at fit time. Future forecasts always start with season[0].
    const season = fit.season.map((_, i) => result(fit.season[(y.length + i) % m]! * unit, "Season"))
    return { parameters: { method, ...trend, gamma, season }, residualStdError }
  })
})
