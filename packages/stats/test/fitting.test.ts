import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { Effect } from "effect"
import { close, reference, table } from "./fixtures.ts"

layer(Frame.local)("Distribution fitting", it => {
  for (const family of ["normal", "logNormal", "exponential", "gamma", "weibull", "beta", "poisson", "bernoulli"] as const) {
    it.effect(`matches SciPy's parameters and likelihood for ${family}`, () => Effect.gen(function*() {
      const fit = family === "bernoulli"
        ? yield* table.pipe(Stats.fitDistribution({ family, value: $ => $.group }))
        : yield* Stats.fitDistribution(table, { family, value: $ => family === "beta" ? $.x.div(20) : $.x })
      expect(fit.n).toBe(12)
      expect(fit.family).toBe(family)
      const parameters = Object.values(fit.parameters)
      close([...parameters, fit.logLikelihood], reference.fits[family], family === "beta" ? 9 : 10)
      close([fit.aic, fit.bic], [2 * parameters.length - 2 * fit.logLikelihood, Math.log(12) * parameters.length - 2 * fit.logLikelihood])
      const median = yield* fit.distribution.quantile(0.5)
      expect(fit.distribution.cdf(median)).toBeGreaterThanOrEqual(0.5 - 1e-14)
    }))
  }

  it.effect("rescaling a duration changes the rate or scale and preserves its fitted shape", () => Effect.gen(function*() {
    for (const family of ["gamma", "weibull"] as const) {
      const base = yield* Stats.fitDistribution(table, { family, value: $ => $.x })
      const longer = yield* Stats.fitDistribution(table, { family, value: $ => $.x.mul(1e80) })
      expect(longer.parameters.shape).toBeCloseTo(base.parameters.shape, 10)
      expect(longer.distribution.mean! / 1e80).toBeCloseTo(base.distribution.mean!, 10)
    }
    const reflected = yield* table.pipe(Stats.fitDistribution({ family: "beta", value: $ => $.x.mul(-1).add(20).div(20) }))
    const { alpha, beta } = reflected.parameters
    close([beta, alpha], reference.fits.beta.slice(0, 2), 9)
  }))

  it.effect("rejects singular, nearly singular and out-of-support shape fits", () => Effect.gen(function*() {
    for (const family of ["gamma", "weibull", "beta"] as const) {
      const constant = Frame.fromRows([{ x: 0.25 }, { x: 0.25 }])
      expect(yield* Effect.flip(Stats.fitDistribution(constant, { family, value: $ => $.x })))
        .toMatchObject({ reason: "ConstantSample" })
      const tooClose = Frame.fromRows([{ x: 0.25 }, { x: 0.25 + 1e-12 }])
      expect(yield* Effect.flip(Stats.fitDistribution(tooClose, { family, value: $ => $.x })))
        .toMatchObject({ reason: "NumericRange" })
      const invalid = Frame.fromRows([{ x: 0.25 }, { x: family === "beta" ? 1 : 0 }])
      expect(yield* Effect.flip(Stats.fitDistribution(invalid, { family, value: $ => $.x })))
        .toMatchObject({ reason: "InvalidObservation", column: "value", row: 2 })
    }
  }))

  it.effect("handles point masses but rejects undefined parameters and support violations", () => Effect.gen(function*() {
    const data = Frame.fromRows([{ x: null }, { x: 0 }, { x: 0 }])
    const fit = yield* Stats.fitDistribution(data, { family: "poisson", value: $ => $.x })
    expect(fit).toMatchObject({ n: 2, dropped: 1, parameters: { rate: 0 } })
    expect(fit.distribution.pmf(0)).toBe(1)
    for (const family of ["exponential", "normal"] as const) {
      expect(yield* Effect.flip(Stats.fitDistribution(data, { family, value: $ => $.x }))).toMatchObject({ reason: "ConstantSample" })
    }
    const invalid = yield* Effect.flip(Stats.fitDistribution(data, { family: "logNormal", value: $ => $.x }))
    expect(invalid).toMatchObject({ reason: "InvalidObservation", row: 2, column: "value" })
    expect(yield* Effect.flip(Stats.fitDistribution(table, { family: "bernoulli", value: $ => $.x })))
      .toMatchObject({ reason: "InvalidObservation", row: 1 })
  }))
})
