import { expect, layer } from "@effect/vitest"
import { Columns, Frame } from "@foldy/frame"
import { Stats, type Coefficient } from "@foldy/stats"
import { Effect } from "effect"
import { close, reference, rows } from "./fixtures.ts"

const observations = rows.map((row, i) => ({ ...row, q: reference.queue[i]! }))
const table = Frame.fromRows(observations)
function asRow(coef: Coefficient) {
  return [coef.estimate, coef.standardError, coef.statistic, coef.pValue, coef.confidenceInterval.lower, coef.confidenceInterval.upper]
}

layer(Frame.local)("Regression", it => {
  for (const kind of ["ols", "HC3", "noConstant", "binomial", "poisson"] as const) {
    it.effect(`matches statsmodels for ${kind} estimation, inference, fit and prediction`, () => Effect.gen(function*() {
      const expected = reference.regression[kind]
      const fit = kind === "binomial" ? yield* table.pipe(Stats.glm({
        family: "binomial", response: $ => $.group, predictors: $ => ({ time: $.x, queue: $.q }),
      })) : kind === "poisson" ? yield* Stats.glm(table, {
        family: "poisson", response: $ => $.y, predictors: $ => ({ time: $.x, queue: $.q }),
      }) : yield* table.pipe(Stats.ols({
        response: $ => $.y, predictors: $ => ({ time: $.x, queue: $.q }),
        intercept: kind !== "noConstant", covariance: kind === "HC3" ? "HC3" : "classical",
      }))
      expect(fit.n).toBe(12)
      expect(Object.keys(fit.coefficients)).toEqual(["time", "queue"])
      const coefficients = [...(fit.intercept ? [fit.intercept] : []), fit.coefficients.time, fit.coefficients.queue]
      expect(coefficients).toHaveLength(expected.coefficients.length)
      coefficients.forEach((value, i) => close(asRow(value), expected.coefficients[i]!, 7))
      const contrast = yield* Stats.contrast(fit, { weights: { time: 1, queue: -2 } })
      close(asRow(contrast).slice(0, 4), expected.contrast, 7)
      const joint = yield* Stats.wald(fit, [
        { weights: { time: 1 }, nullValue: 0.25 }, { weights: { queue: 1 }, nullValue: -0.5 },
      ])
      expect(joint.reference).toBe(fit.family === "gaussian" ? "F" : "chi-square")
      expect(joint.df).toBe(2)
      close([joint.statistic, joint.pValue], expected.joint, 7)
      const single = yield* Stats.wald(fit, [{ weights: { time: 1, queue: -2 } }])
      expect(single.pValue).toBeCloseTo(contrast.pValue!, 10)
      close([fit.logLikelihood, fit.aic, fit.bic], expected.likelihood, 8)
      if (fit.family === "gaussian") {
        const metrics = [fit.rSquared, fit.adjustedRSquared, fit.residualSumSquares, fit.residualStdError]
        if (kind !== "HC3") metrics.push(fit.fStatistic, fit.fPValue)
        else expect(fit.fStatistic).toBeNull()
        close(metrics, expected.metrics)
      } else {
        close([fit.deviance, fit.nullDeviance, fit.pearsonChiSquare], expected.metrics, 8)
        expect(fit.iterations).toBeGreaterThan(1)
      }
      const predictors = { time: 13, queue: 2 }
      const pred = yield* Stats.estimate(fit, { predictors })
      close([pred.estimate, pred.confidenceInterval.lower, pred.confidenceInterval.upper], expected.estimate, 7)
      const next = Stats.estimate(fit, { predictors, interval: "prediction" })
      if (kind === "ols" || kind === "noConstant") {
        const ci = (yield* next).confidenceInterval
        close([ci.lower, ci.upper], expected.prediction)
      } else expect(yield* Effect.flip(next)).toMatchObject({ reason: "InvalidArgument" })
      const scored = yield* table.pipe(Stats.predict(fit, { as: "score" }), Frame.collect)
      close(scored.map(s => s.score), expected.fitted, 8)
      const future = Frame.fromRows([{ x2: 13, q2: 1 }])
      const [row] = yield* Frame.collect(Stats.predict(fit, future, { as: "next", predictors: $ => ({ time: $.x2, queue: $.q2.add(1) }) }))
      expect(row!.next).toBeCloseTo(pred.estimate, 12)
    }))
  }

  it.effect("fits Poisson rates with unequal exposure and scores in the requested time units", () => Effect.gen(function*() {
    const data = observations.map((row, i) => ({ ...row, hours: reference.hours[i]! }))
    const sample = Frame.fromRows([...data, { ...data[0]!, hours: null }])
    const fit = yield* sample.pipe(Stats.glm({
      family: "poisson", response: $ => $.y, predictors: $ => ({ exposure: $.x, queue: $.q }), exposure: $ => $.hours,
    }))
    expect(fit).toMatchObject({ n: 12, dropped: 1, hasExposure: true, dfResidual: 9 })
    const expected = reference.regression.rates
    const coefficients = [fit.intercept!, fit.coefficients.exposure, fit.coefficients.queue]
    coefficients.forEach((value, i) => close(asRow(value), expected.coefficients[i]!, 7))
    close([fit.deviance, fit.nullDeviance, fit.pearsonChiSquare], expected.metrics, 8)
    close([fit.logLikelihood, fit.aic, fit.bic], expected.likelihood, 8)
    const forecasts = yield* Frame.fromRows(data).pipe(Stats.predict(fit, { as: "expected" }), Frame.collect)
    close(forecasts.map(row => row.expected), expected.fitted, 8)
    const predictors = { exposure: 13, queue: 2 }
    const perHour = yield* Stats.estimate(fit, { predictors })
    const shift = yield* Stats.estimate(fit, { predictors, exposure: 3 })
    expect(shift.linkStandardError).toBe(perHour.linkStandardError)
    expect(shift.estimate).toBeCloseTo(perHour.estimate * 3, 12)
    close([shift.estimate, shift.confidenceInterval.lower, shift.confidenceInterval.upper], expected.estimate, 7)
    const incoming = Frame.fromRows([{ x: 13, q: 2, minutes: 180 }])
    const [order] = yield* incoming.pipe(
      Stats.predict(fit, { as: "rate", predictors: $ => ({ exposure: $.x, queue: $.q }) }),
      Stats.predict(fit, { as: "total", predictors: $ => ({ exposure: $.x, queue: $.q }), exposure: $ => $.minutes.div(60) }),
      Frame.collect,
    )
    close([order!.rate, order!.total], [perHour.estimate, shift.estimate])
    expect(yield* Effect.flip(Stats.estimate(fit, { predictors, exposure: 0 }))).toMatchObject({ reason: "InvalidArgument" })
    expect(yield* Effect.flip(Stats.glm(table, {
      family: "poisson", response: $ => $.y, predictors: $ => ({ time: $.x }), exposure: $ => $.q,
    }))).toMatchObject({ reason: "InvalidObservation", column: "exposure", row: 1 })
    const bad = Stats.predict(fit, table, {
      as: "score", predictors: $ => ({ exposure: $.x, queue: $.q }), exposure: $ => $.q,
    })
    expect(yield* Effect.flip(Frame.collect(bad))).toMatchObject({ _tag: "DataViolation" })
  }))

  it.effect("returns one keyed row per complete case and agrees with statsmodels influence measures", () => Effect.gen(function*() {
    let reads = 0
    const data = observations.map((row, i) => ({ ...row, key: `shift ${i}` }))
    const input = Frame.fromEffect(Effect.sync(() => {
      reads++
      return [{ ...data[0]!, x: null }, ...data]
    }))
    const { fit, diagnostics } = yield* input.pipe(Stats.olsInfluence({
      response: $ => $.y, predictors: $ => ({ key: $.x, response: $.q }), key: $ => $.key,
    }))
    expect(fit).toMatchObject({ n: 12, dropped: 1 })
    const report = yield* Frame.collect(diagnostics)
    expect(report.map(r => r.key)).toEqual(data.map(x => x.key))
    expect(reads).toBe(1)
    close(report.map(r => r.fitted), reference.regression.ols.fitted)
    close(report.map(r => r.leverage), reference.influence.leverage)
    close(report.map(r => r.studentized), reference.influence.studentized)
    close(report.map(r => r.pressResidual), reference.influence.press)
    close(report.map(r => r.cooksDistance), reference.influence.cooks)
    const repeated = yield* Effect.flip(Stats.wald(fit, [{ weights: { key: 1 } }, { weights: { key: -2 } }]))
    expect(repeated).toMatchObject({ reason: "SingularDesign" })
  }))

  it.effect("rejects ambiguous row keys and leaves undefined deletion measures null", () => Effect.gen(function*() {
    const data = Frame.fromRows([{ x: 1, y: 0 }, { x: 0, y: 3 }, { x: 0, y: 2 }])
    const duplicate = yield* Effect.flip(Stats.olsInfluence(data, {
      response: $ => $.y, predictors: $ => ({ x: $.x }), key: $ => $.x,
    }))
    expect(duplicate).toMatchObject({ reason: "InvalidObservation" })
    const { diagnostics } = yield* Stats.olsInfluence(data, {
      response: $ => $.y, predictors: $ => ({ x: $.x }), key: $ => $.y,
    })
    const [row] = yield* Frame.collect(diagnostics)
    expect(row).toMatchObject({ key: 0, studentized: null, pressResidual: null, cooksDistance: null })
  }))

  it.effect("keeps expression bindings after snapshot release and diagnoses collisions", () => Effect.gen(function*() {
    const fit = yield* Frame.withMaterialized(table, s => Stats.ols(s, {
      response: $ => $.y, predictors: $ => ({ scaled: $.x.mul(2), wait: $.q }),
    }))
    expect(Object.isFrozen(fit.coefficients)).toBe(true)
    const future = yield* Frame.collect(table.pipe(Stats.predict(fit, { as: "fitted" })))
    close(future.map(x => x.fitted), reference.regression.ols.fitted)
    // @ts-expect-error Runtime JavaScript can still supply an existing name.
    const collision = Stats.predict(fit, table.pipe(Columns.select($ => ({ x: $.x, y: $.y, q: $.q, group: $.group, score: $.x }))), { as: "score" })
    expect(yield* Effect.flip(Frame.check(collision))).toMatchObject({ _tag: "InvalidPlan" })
    // @ts-expect-error Rows with undeclared keys are checked at execution time.
    const dynamic = Stats.predict(fit, table.pipe(Columns.derive($ => ({ score: $.x }))), { as: "score" })
    expect(yield* Effect.flip(Frame.collect(dynamic))).toMatchObject({ _tag: "DataViolation", rule: "projection-column-collision" })
    // @ts-expect-error Unbound training features must be supplied.
    const missing = Stats.predict(fit, table, { as: "z", predictors: $ => ({ scaled: $.x }) })
    expect(yield* Effect.flip(Frame.check(missing))).toMatchObject({ _tag: "InvalidPlan" })
    const unknown = Stats.predict(fit, Frame.fromRows([{ x: null, y: 1 }]), {
      as: "score", predictors: $ => ({ scaled: $.x, wait: $.y }),
    })
    expect(yield* Effect.flip(Frame.collect(unknown))).toMatchObject({ _tag: "DataViolation", rule: "finite-projection-binding" })
    expect(yield* Effect.flip(Stats.contrast(fit, { weights: {} }))).toMatchObject({ reason: "InvalidArgument" })
  }))

  it.effect("preserves variation around a large offset when fitting and scoring", () => Effect.gen(function*() {
    const origin = 2 ** 50
    const input = Frame.fromRows([0, 1, 2, 3, 4, 5].map(i => ({ x: origin + i, y: 3 * i + 2 })))
    const fit = yield* Stats.ols(input, { response: $ => $.y, predictors: $ => ({ offset: $.x }) })
    expect(fit.coefficients.offset.estimate).toBeCloseTo(3, 12)
    const scored = yield* Frame.collect(Stats.predict(fit, input, { as: "fitted" }))
    close(scored.map(row => row.fitted), [2, 5, 8, 11, 14, 17])
  }))

  it.effect("fits complete cases, with strict validation and pre-deletion bounds", () => Effect.gen(function*() {
    const data = Frame.fromRows([...observations, { x: null, y: 1, group: true, q: 4 }])
    const fit = yield* Stats.ols(data, { response: $ => $.y, predictors: $ => ({ x: $.x, queue: $.q }) })
    expect(fit).toMatchObject({ n: 12, dropped: 1 })
    expect(yield* Effect.flip(Stats.ols(data, { response: $ => $.y, predictors: $ => ({ x: $.x }), missing: "fail" })))
      .toMatchObject({ reason: "InvalidObservation", row: 13, column: "x" })
    expect(yield* Effect.flip(Stats.ols(data, { response: $ => $.y, predictors: $ => ({ x: $.x }), maxRows: 12 })))
      .toMatchObject({ _tag: "OutputLimitExceeded" })
  }))

  it.effect("rejects aliases, insufficient rank, unit leverage and invalid responses", () => Effect.gen(function*() {
    const rank = yield* Effect.flip(table.pipe(Stats.ols({ response: $ => $.y, predictors: $ => ({ x: $.x, clone: $.x.mul(3) }) })))
    expect(rank).toMatchObject({ reason: "SingularDesign" })
    const constant = yield* Effect.flip(Stats.ols(table, { response: $ => $.y, predictors: $ => ({ x: $.x.mul(0) }) }))
    expect(constant).toMatchObject({ reason: "SingularDesign" })
    const leverage = Frame.fromRows([{ x: 1, y: 0 }, { x: 0, y: 3 }, { x: 0, y: 2 }])
    expect(yield* Effect.flip(Stats.ols(leverage, { response: $ => $.y, predictors: $ => ({ x: $.x }), covariance: "HC3" })))
      .toMatchObject({ reason: "SingularDesign" })
    const tiny = yield* Effect.flip(Stats.ols(table.pipe(Frame.limit(2)), { response: $ => $.y, predictors: $ => ({ x: $.x }) }))
    expect(tiny).toMatchObject({ reason: "InsufficientData" })
    expect(yield* Effect.flip(Stats.glm(table, { family: "poisson", response: $ => $.y.add(0.5), predictors: $ => ({ x: $.x }) })))
      .toMatchObject({ reason: "InvalidObservation" })
    expect(yield* Effect.flip(Stats.glm(table, { family: "binomial", response: $ => $.y, predictors: $ => ({ x: $.x }) })))
      .toMatchObject({ reason: "InvalidObservation" })
  }))

  it.effect("does not mistake QR roundoff in an exact fit for estimable noise", () => Effect.gen(function*() {
    const data = Frame.fromRows([0, 1, 2, 3, 4].map(x => ({ x, y: 1 + x * 2 })))
    for (const covariance of ["classical", "HC3"] as const) {
      const { fit, diagnostics } = yield* Stats.olsInfluence(data, {
        response: $ => $.y, predictors: $ => ({ slope: $.x }), key: $ => $.x, covariance,
      })
      expect(fit).toMatchObject({
        rSquared: 1, fStatistic: null, fPValue: null, logLikelihood: null, aic: null, bic: null,
        residualSumSquares: 0, residualStdError: 0,
      })
      expect(fit.coefficients.slope).toMatchObject({ standardError: 0, statistic: null, pValue: null })
      for (const row of yield* Frame.collect(diagnostics)) {
        expect(row).toMatchObject({ residual: 0, studentized: null, cooksDistance: null })
      }
    }
    const noisy = Frame.fromRows([0, 1, 2, 3, 4].map(x => ({ x, y: 1 + x * 2 + (x === 3 ? 1e-10 : 0) })))
    const fit = yield* Stats.ols(noisy, { response: $ => $.y, predictors: $ => ({ x: $.x }) })
    expect(fit.residualStdError).toBeGreaterThan(0)
    expect(fit.fStatistic).not.toBeNull()
  }))

  it.effect("checks a constant response against the actual GLM design", () => Effect.gen(function*() {
    // At slope zero the score is zero for this symmetric design. Adding
    // an intercept instead would allow the fitted mean to approach zero.
    const data = Frame.fromRows([-2, -1, 1, 2].map(x => ({ x, y: 0 })))
    for (const family of ["binomial", "poisson"] as const) {
      const fit = yield* Stats.glm(data, {
        family, response: $ => $.y, predictors: $ => ({ slope: $.x }), intercept: false,
      })
      expect(fit.intercept).toBeNull()
      expect(fit.coefficients.slope.estimate).toBe(0)
      expect(fit.nullDeviance).toBe(0)
      expect(fit.deviance).toBeCloseTo(family === "binomial" ? 8 * Math.log(2) : 8)
      expect(yield* Effect.flip(Stats.glm(data, {
        family, response: $ => $.y, predictors: $ => ({ slope: $.x }),
      }))).toMatchObject({ reason: "ConstantSample" })
    }
  }))

  it.effect("rejects separated data and unfinished GLM fits", () => Effect.gen(function*() {
    const separated = yield* Effect.flip(table.pipe(Stats.glm({
      family: "binomial", response: $ => $.x.gte(12), predictors: $ => ({ time: $.x }),
    })))
    expect(separated).toMatchObject({ _tag: "StatsError", reason: "NoConvergence" })
    const incomplete = yield* Effect.flip(Stats.glm(table, {
      family: "poisson", response: $ => $.y, predictors: $ => ({ time: $.x }), maxIterations: 1,
    }))
    expect(incomplete).toMatchObject({ _tag: "StatsError", reason: "NoConvergence" })
  }))

  it.effect("uses a stable inverse logit even for extreme linear predictors", () => Effect.gen(function*() {
    const fit = yield* Stats.glm(table, { family: "binomial", response: $ => $.group, predictors: $ => ({ x: $.x }) })
    const future = Frame.fromRows([{ x: -1e6 }, { x: 1e6 }])
    const scores = yield* future.pipe(Stats.predict(fit, { as: "p", predictors: $ => ({ x: $.x }) }), Frame.collect)
    expect(scores.map(row => row.p).sort()).toEqual([0, 1])
  }))
})
