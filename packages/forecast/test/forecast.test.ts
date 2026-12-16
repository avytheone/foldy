import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Effect, Schema } from "effect"
import { close, options, table } from "./fixtures.ts"
import reference from "./reference.json" with { type: "json" }

const alpha = 0.3, beta = 0.2, gamma = 0.2, damping = 0.9, period = 4
const trend = { ...options, alpha, beta }
const seasonal = { ...trend, period, gamma }
const smoothed = {
  ses: Forecast.Ses("ses", { ...options, alpha }),
  holt: Forecast.Holt("holt", trend),
  damped: Forecast.Holt("damped", { ...trend, damping }),
  winters: Forecast.HoltWinters("winters", seasonal),
  dampedWinters: Forecast.HoltWinters("dampedWinters", { ...seasonal, damping }),
}
const orders = { ar: [2, 0, 0], ma: [0, 0, 1], arma: [1, 0, 1], integrated: [1, 1, 0], twice: [0, 2, 0] } as const
const request = { horizon: reference.horizon }

layer(Frame.local)("Forecast distributions", it => {
  it.effect("computes five benchmarks by hand, including the dependence across horizon steps", () => Effect.gen(function*() {
    // First differences are 2, 3, 1. Seasonal differences at lag two are 5, 4.
    const data = table([1, 3, 6, 7])
    const check = { horizon: 3 }
    const models = [
      { model: Forecast.Mean("mean", options), points: [4.25, 4.25, 4.25], sigma: Math.sqrt(22.75 / 3), factor: 1.25, joint: 5.25 },
      { model: Forecast.Naive("naive", options), points: [7, 7, 7], sigma: Math.sqrt(14 / 3), factor: 3, joint: 14 },
      { model: Forecast.Drift("drift", options), points: [9, 11, 13], sigma: 1, factor: 6, joint: 26 },
      { model: Forecast.MovingAverage("recent", { ...options, window: 2 }), points: [6.5, 6.5, 6.5], sigma: Math.SQRT1_2, factor: 1.5, joint: 7.5 },
      { model: Forecast.SeasonalNaive("cycle", { ...options, period: 2 }), points: [6, 7, 6], sigma: Math.sqrt(41 / 2), factor: 2, joint: 6 },
    ]
    for (const { model, points, sigma, factor, joint } of models) {
      const fit = yield* model.fit(data)
      const rows = yield* Frame.collect(yield* fit.predict(check))
      const total = yield* fit.total(check)
      expect(rows.map(p => p.horizon)).toEqual([1, 2, 3])
      expect(rows.map(p => p.time)).toEqual([5, 6, 7])
      expect(rows.map(p => p.prediction)).toEqual(points)
      expect(fit.residualStdError).toBeCloseTo(sigma, 12)
      expect(rows[2]!.stdError).toBeCloseTo(sigma * Math.sqrt(factor), 12)
      expect(total).toMatchObject({ horizon: 3, startTime: 5, endTime: 7, prediction: points.reduce((a, b) => a + b) })
      expect(total.stdError).toBeCloseTo(sigma * Math.sqrt(joint), 12)
      expect(total.upper).toBeCloseTo(total.prediction + 1.959963984540054 * total.stdError!, 11)
    }
  }))

  for (const name of Object.keys(smoothed) as Array<keyof typeof smoothed>) {
    it.effect(`matches statsmodels for ${name} with known initial state and innovation covariance`, () => Effect.gen(function*() {
      const fit = yield* smoothed[name].fit(table(reference.y))
      const rows = yield* Frame.collect(yield* fit.predict(request))
      const total = yield* fit.total(request)
      const expected = reference.models[name]
      close(rows.map(p => p.prediction), expected.prediction)
      close(rows.map(p => p.stdError), expected.se)
      close([total.prediction, total.stdError, total.lower, total.upper], expected.total)
    }))
  }

  it.effect("recovers smoothing weights estimated independently with SciPy and statsmodels", () => Effect.gen(function*() {
    const data = table(reference.y)
    const estimates = {
      ses: yield* Forecast.Ses("free/level", options).fit(data),
      holt: yield* Forecast.Holt("free/trend", { ...options, damping }).fit(data),
      winters: yield* Forecast.HoltWinters("free/season", { ...options, period }).fit(data),
    }
    for (const name of Object.keys(estimates) as Array<keyof typeof estimates>) {
      const fit = estimates[name], state = fit.parameters
      const expected = reference.estimated[name]
      const weights = [state.alpha]
      if (state.method !== "ses") weights.push(state.beta)
      if (state.method === "holtWinters") weights.push(state.gamma)
      close(weights, expected.weights, 6)
      expect(fit.residualStdError).toBeCloseTo(expected.scale, 11)
      expect((yield* fit.total(request)).prediction).toBeCloseTo(expected.total, 5)
    }
  }))

  for (const name of Object.keys(orders) as Array<keyof typeof orders>) {
    it.effect(`matches independent conditional least squares, inverse filtering and ARIMA covariance for ${name}`, () => Effect.gen(function*() {
      const model = Forecast.Arima(name, { ...options, order: orders[name] })
      const fit = yield* model.fit(table(reference.series))
      const { ar, ma, intercept } = fit.parameters
      const expected = reference.models[name]
      const digits = ma.length ? 5 : 10
      close([...ar, ...ma, ...(orders[name][1] === 0 ? [intercept] : [])], expected.coef, digits)
      const loaded = Schema.decodeSync(model.Fitted)(Schema.encodeSync(model.Fitted)(fit))
      const rows = yield* Frame.collect(yield* loaded.predict(request))
      const total = yield* loaded.total(request)
      close(rows.map(p => p.prediction), expected.prediction, digits)
      close(rows.map(p => p.stdError), expected.se, digits)
      close([total.prediction, total.stdError, total.lower, total.upper], expected.total, digits)
    }))
  }

  it.effect("relates ARIMA(0,1,0) to the naive benchmark, with drift if requested", () => Effect.gen(function*() {
    const data = table([1, 3, 2, 6, 8])
    const walk = yield* Forecast.Arima("walk", { ...options, order: [0, 1, 0] }).fit(data)
    const naive = yield* Forecast.Naive("last", options).fit(data)
    expect(yield* walk.total(request)).toEqual(yield* naive.total(request))
    const withDrift = yield* Forecast.Arima("growth", { ...options, order: [0, 1, 0], constant: true }).fit(data)
    expect(withDrift.parameters.intercept).toBe(1.75)
    expect((yield* Frame.collect(yield* withDrift.predict(request)))[1]!.prediction).toBe(11.5)
  }))

  it.effect("keeps the AR coefficients and innovation scale when the level shifts by a large constant", () => Effect.gen(function*() {
    const data = [...reference.y, ...reference.y]
    for (const order of [[2, 0, 0], [1, 1, 0]] as const) {
      const Model = Forecast.Arima("offset", { ...options, order, constant: true })
      const original = yield* Model.fit(table(data))
      const shifted = yield* Model.fit(table(data.map(v => v + 3e15)))
      close(shifted.parameters.ar, original.parameters.ar)
      expect(shifted.residualStdError).toBeCloseTo(original.residualStdError!, 12)
      expect((yield* shifted.total(request)).stdError).toBeCloseTo((yield* original.total(request)).stdError!, 11)
    }
  }))

  it.effect("fits only the missing smoothing weights, keeps fixed values and exactly reproduces a linear seasonal profile", () => Effect.gen(function*() {
    const data = table(reference.y)
    const optimized = yield* Forecast.HoltWinters("auto", { ...options, period, beta, damping }).fit(data)
    const fixed = yield* smoothed.dampedWinters.fit(data)
    expect(optimized.residualStdError!).toBeLessThan(fixed.residualStdError!)
    expect(optimized.parameters).toMatchObject({ beta, damping })
    expect(optimized.parameters.alpha + optimized.parameters.gamma).toBeLessThanOrEqual(1)
    const line = Array.from({ length: 34 }, (_, i) => 4 + i * 0.5 + [1, 0, 2, -3][i % 4]!)
    const fit = yield* smoothed.winters.fit(table(line.slice(0, 24)))
    close((yield* Frame.collect(yield* fit.predict(request))).map(p => p.prediction), line.slice(24))
    expect(fit.residualStdError).toBe(0)
    expect((yield* fit.total(request)).stdError).toBe(0)
  }))

  it.effect("reports unavailable intervals for minimal training and finite answers across distant scales", () => Effect.gen(function*() {
    const lonely = yield* Forecast.Naive("one", options).fit(table([5]))
    expect((yield* lonely.total(request))).toMatchObject({ lower: null, upper: null, stdError: null, prediction: 50 })
    const small = yield* Forecast.Drift("two", options).fit(table([0, 1]))
    expect((yield* Frame.collect(yield* small.predict(request)))[0]).toMatchObject({ prediction: 2, lower: null, upper: null })
    const cycle = yield* Forecast.SeasonalNaive("oneWeek", { ...options, period: 3 }).fit(table([2, 3, 4]))
    expect((yield* cycle.total(request)).stdError).toBeNull()
    for (const magnitude of [1e-250, 1e250]) {
      const fit = yield* Forecast.Naive("large", options).fit(table([magnitude, 2 * magnitude, magnitude]))
      expect(fit.residualStdError! / magnitude).toBeCloseTo(1, 12)
      expect((yield* fit.total(request)).prediction / magnitude).toBeCloseTo(10, 12)
    }
    const huge = yield* Forecast.Mean("huge", options).fit(table([Number.MAX_VALUE, Number.MAX_VALUE]))
    expect(yield* Effect.flip(huge.total(request))).toMatchObject({ reason: "NumericRange" })
    expect((yield* Frame.collect(yield* huge.predict(request)))[0]!.prediction).toBe(Number.MAX_VALUE)
  }))
})
