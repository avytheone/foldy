import { Frame } from "@foldy/frame"
import { floatUnits, fromUnits } from "@foldy/frame/adapter"
import { Distribution } from "@foldy/stats"
import { calculation, fail, result, spaced, sum } from "@foldy/stats/adapter"
import { Effect } from "effect"
import { count, type PredictOptions } from "./options.ts"
import type { Parameters, Trained } from "./internal/state.ts"

interface Interval {
  readonly prediction: number
  readonly confidence: number
  readonly stdError: number | null
  readonly lower: number | null
  readonly upper: number | null
}

export interface Prediction extends Interval {
  readonly time: number
  /** One-based steps ahead of the forecast origin. */
  readonly horizon: number
}

/** Joint forecast for the sum of all future observations from startTime through endTime. */
export interface ForecastTotal extends Interval {
  readonly startTime: number
  readonly endTime: number
  readonly horizon: number
}

interface Request {
  readonly horizon: number
  readonly confidence: number
  readonly critical: number
}

export const request = Effect.fnUntraced(function*(options: PredictOptions) {
  const { horizon, confidence } = yield* calculation(() => {
    if (!options || typeof options !== "object") fail("InvalidArgument", "Expected prediction options")
    const { horizon, confidence = 0.95 } = options
    if (!Number.isFinite(confidence) || confidence <= 0 || confidence >= 1) {
      fail("InvalidArgument", "confidence must be in (0, 1)")
    }
    return { horizon: count(horizon, "horizon"), confidence }
  })
  const normal = yield* Distribution.normal()
  const critical = yield* normal.inverseSurvival((1 - confidence) / 2)
  return { horizon, confidence, critical }
})

type Step = (h: number) => readonly [prediction: number, impulse: number]

function arimaStep({ ar, ma, observations, innovations, anchors, intercept }: Extract<Parameters, { method: "arima" }>): Step {
  const values = [...observations], errors = [...innovations], levels = [...anchors]
  const impulses = ar.map(() => 0), integrals = anchors.map(() => 0)
  return h => {
    const next = intercept + sum(ar.length, j => ar[j]! * values[ar.length - j - 1]!)
      + sum(ma.length, j => ma[j]! * errors[ma.length - j - 1]!)
    // Filter a single unit innovation through the same AR and integration recurrences.
    const response = (h === 1 ? 1 : ma[h - 2] ?? 0)
      + sum(ar.length, j => ar[j]! * impulses[ar.length - j - 1]!)
    if (ar.length) {
      values.shift()
      values.push(next)
      impulses.shift()
      impulses.push(response)
    }
    if (ma.length) {
      errors.shift()
      errors.push(0)
    }
    let prediction = next, impulse = response
    for (let i = levels.length - 1; i >= 0; i--) {
      prediction += levels[i]!
      impulse += integrals[i]!
      levels[i] = prediction
      integrals[i] = impulse
    }
    return [prediction, impulse]
  }
}

function future(state: Parameters): Step {
  switch (state.method) {
    case "mean": case "movingAverage": return h => [state.level, h === 1 ? 1 : 0]
    case "naive": return () => [state.last, 1]
    case "drift": return h => [state.last + state.slope * h, 1]
    case "seasonalNaive": return h => {
      const position = (h - 1) % state.cycle.length
      return [state.cycle[position]!, position === 0 ? 1 : 0]
    }
    case "arima": return arimaStep(state)
    case "ses": return h => [state.level, h === 1 ? 1 : state.alpha]
    case "holt": case "holtWinters": {
      const { level, slope, alpha, beta, damping } = state
      const season = state.method === "holtWinters" ? state.season : []
      let trend = 0, power = 1
      return h => {
        const seasonal = state.method === "holtWinters" && (h - 1) % season.length === 0 ? state.gamma : 0
        const impulse = h === 1 ? 1 : alpha + alpha * beta * trend + seasonal
        power *= damping
        trend += power
        return [level + slope * trend + (season.length ? season[(h - 1) % season.length]! : 0), impulse]
      }
    }
  }
}

// The mean and drift benchmarks include the variance of the estimated
// mean or slope. That estimation error is shared by all future periods.
function estimation({ parameters: state, n }: Trained, h: number, total: boolean) {
  if (state.method === "mean" || state.method === "movingAverage") {
    return (total ? h * h : 1) / (state.method === "mean" ? n : state.window)
  }
  if (state.method === "drift") return (total ? h * (h + 1) / 2 : h) ** 2 / (n - 1)
  return 0
}

function interval(point: number, variance: number, scale: number | null, { confidence, critical }: Request): Interval {
  const prediction = result(point, "Forecast")
  const stdError = scale === null ? null : result(scale * Math.sqrt(variance), "Forecast scale")
  const lower = stdError === null ? null : result(prediction - stdError * critical, "Lower prediction limit")
  const upper = stdError === null ? null : result(prediction + stdError * critical, "Upper prediction limit")
  return { prediction, confidence, stdError, lower, upper }
}

/** Walk the path once. Each innovation affects several future observations.
 * For a sum, add its responses before squaring, retaining their covariance. */
export const simulate = Effect.fnUntraced(function*(fit: Trained, settings: Request, mode: "rows" | "total" | "both") {
  const { horizon } = settings
  const { lastTime, step, residualStdError } = fit
  const next = future(fit.parameters)
  const rows: Prediction[] = []
  let units = 0n
  let previous = lastTime, variance = 0, sumResponse = 0, totalVariance = 0
  for (let start = 1; start <= horizon; start += 2048) {
    if (start > 1) yield* Effect.yieldNow
    yield* calculation(() => {
      for (let h = start; h <= Math.min(horizon, start + 2047); h++) {
        const distance = h * step
        const time = result(Number.isFinite(distance) ? lastTime + distance : previous + step, "Future time")
        if (!spaced(previous, time, step, lastTime)) fail("NumericRange", "Future time keys cannot represent the requested spacing")
        previous = time
        const [point, impulse] = next(h)
        if (mode !== "total") {
          variance += impulse * impulse
          rows.push({ time, horizon: h, ...interval(point, variance + estimation(fit, h, false), residualStdError, settings) })
        }
        if (mode !== "rows") {
          units += floatUnits(result(point, "Forecast"))
          sumResponse += impulse
          totalVariance += sumResponse ** 2
        }
      }
    })
  }
  const total = mode === "rows" ? undefined : yield* calculation((): ForecastTotal => ({
    startTime: lastTime + step, endTime: previous, horizon,
    ...interval(fromUnits(units, 1n), totalVariance + estimation(fit, horizon, true), residualStdError, settings),
  }))
  return { rows, total }
})

export const predict = Effect.fn("Forecast.predict")(function*(fit: Trained, options: PredictOptions) {
  const { rows } = yield* simulate(fit, yield* request(options), "rows")
  return Frame.fromRows(rows)
})

export const total = Effect.fn("Forecast.total")(function*(fit: Trained, options: PredictOptions) {
  const { total } = yield* simulate(fit, yield* request(options), "total")
  return total!
})
