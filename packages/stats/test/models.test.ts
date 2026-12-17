import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { Effect, Layer, Schema } from "effect"
import { evaluate, holdout } from "../examples/holdout.ts"
import { forecast, load, Sales, SalesJson, sales, serve, upcoming } from "../examples/sales.ts"
import { close, reference, rows } from "./fixtures.ts"
import fixture from "./sales-v1.json" with { type: "json" }

const sample = Frame.fromRows(rows.map((row, i) => ({ ...row, q: reference.queue[i]!, hours: reference.hours[i]!, id: i })))
const future = Frame.fromRows([{ x: 13, q: 2, hours: 3 }])

layer(Frame.local)("Named models", it => {
  it.effect("varies one input of a fitted model while holding the others fixed", () => Effect.gen(function*() {
    const Shift = Schema.Struct({ visitors: Schema.Number, price: Schema.Number })
    const price = Frame.field(Shift, "price")
    const alternatives = Frame.vary({ visitors: 35, price: 20 }, price.lens, [18, 20, 22])
    const model = yield* Sales.fit(sales)
    const curve = yield* Frame.collect(model.predict(alternatives))
    expect(curve.map(price.read)).toEqual([18, 20, 22])
    expect(curve.map(row => row.visitors)).toEqual([35, 35, 35])
    close(curve.map(row => row.expectedSales), [235 / 24, 199 / 24, 163 / 24])
  }))

  it.effect("fits once, serves a schedule without labels and restores all inference from the v1 snapshot", () => Effect.gen(function*() {
    const fit = yield* sales.pipe(Stats.fit(Sales))
    const json = yield* Schema.encodeEffect(SalesJson)(fit)
    const restore = Schema.decodeUnknownEffect(SalesJson)
    const restored = yield* restore(json)
    const previous = yield* Schema.decodeUnknownEffect(Sales.Fitted)(fixture)
    expect(yield* Schema.encodeEffect(SalesJson)(restored)).toBe(json)
    expect(JSON.parse(json)).toMatchObject({ format: "foldy/ols/1", report: { n: 6, dropped: 0 }, covariance: "HC3" })
    expect(json).not.toContain("expressions")
    expect(json).not.toContain("copies")
    expect(Object.isFrozen(restored.coefficients.traffic)).toBe(true)
    expect(restored.coefficients).toEqual(fit.coefficients)
    const expected = yield* forecast
    const active = Layer.effect(Sales.Current, sales.pipe(Sales.fit))
    close(expected.map(x => x.expectedSales), [145 / 24, 199 / 24])
    expect(expected.map(x => x.slot)).toEqual(["early", "late"])
    expect(yield* serve.pipe(Effect.provide(load(json)))).toEqual(expected)
    expect(yield* upcoming.pipe(restored.predict, Frame.collect)).toEqual(expected)
    close((yield* Frame.collect(previous.predict(upcoming))).map(x => x.expectedSales), [145 / 24, 199 / 24])
    const live = yield* upcoming.pipe(Sales.predict, Effect.provide(active))
    expect(yield* Frame.collect(live)).toEqual(expected)
    const point = { predictors: { traffic: 25, price: 20 } }
    expect(yield* Stats.estimate(restored, point)).toEqual(yield* Stats.estimate(fit, point))
    const joint = [{ weights: { traffic: 1 } }, { weights: { price: 1 } }]
    expect(yield* Stats.contrast(restored, joint[0]!)).toEqual(yield* Stats.contrast(fit, joint[0]!))
    expect(yield* Stats.wald(restored, joint)).toEqual(yield* Stats.wald(fit, joint))
    expect(yield* Effect.flip(Stats.estimate(restored, { ...point, interval: "prediction" }))).toMatchObject({ reason: "InvalidArgument" })
  }))

  it.effect("isolates concurrent versions, retains lazy sources and permits explicit rebinding", () => Effect.gen(function*() {
    const baseline = yield* Frame.withMaterialized(sales, snapshot => Sales.fit(snapshot))
    const doubled = Frame.fromRows((yield* Frame.collect(sales)).map(row => ({ ...row, copies: row.copies * 2 })))
    const candidate = yield* Stats.fit(doubled, Sales)
    const results = yield* Effect.all([baseline, candidate].map(model =>
      serve.pipe(Effect.provideService(Sales.Current, model))), { concurrency: "unbounded" })
    const both = yield* upcoming.pipe(
      Stats.predict(baseline, { as: "baseline" }), Stats.predict(candidate, { as: "candidate" }), Frame.collect,
    )
    expect(results[0]![0]!.expectedSales).toEqual(both[0]!.baseline)
    expect(results[1]![0]!.expectedSales).toEqual(2 * both[0]!.baseline)
    expect(both[0]!.candidate).toEqual(2 * both[0]!.baseline)
    let reads = 0
    const input = Frame.fromEffect(Effect.sync(() => {
      reads++
      return [{ visitors: 25, price: 20 }]
    }))
    const active = yield* input.pipe(Sales.predict, Effect.provide(Layer.succeed(Sales.Current, candidate)))
    const explicit = baseline.predict(input)
    yield* Frame.check(explicit)
    yield* Frame.check(active)
    expect(reads).toBe(0)
    expect((yield* Frame.collect(explicit))[0]!.expectedSales).toEqual(both[0]!.baseline)
    expect((yield* Frame.collect(active))[0]!.expectedSales).toEqual(both[0]!.candidate)
    expect(reads).toBe(2)
    const other = Frame.fromRows([{ people: 25, cents: 2000 }])
    const plan = other.pipe(Stats.predict(baseline, { as: "forecast", predictors: $ => ({ traffic: $.people, price: $.cents.div(100) }) }))
    expect((yield* Frame.collect(plan))[0]!.forecast).toEqual(both[0]!.baseline)
  }))

  it.effect("evaluates only nonempty holdouts with valid prices", () => Effect.gen(function*() {
    const model = yield* Sales.fit(sales)
    const run = (input: typeof holdout) => evaluate(input).pipe(Effect.provideService(Sales.Current, model))
    expect((yield* run(holdout)).rmse).toBeCloseTo(Math.sqrt(145) / 24, 12)
    expect((yield* run(Frame.fromRows([]))).rmse).toBeNull()
    expect((yield* run(Frame.fromRows([{ visitors: 25, listPrice: 3, discount: 5, copies: 1 }]))).rmse).toBeNull()
  }))

  it.effect("verifies the definition, numerical layout and bindings before reconstructing a model", () => Effect.gen(function*() {
    const original = yield* Sales.fit(sales)
    const raw = yield* Schema.encodeEffect(Sales.Fitted)(original)
    const change = (parameters: object) => ({ ...raw, parameters: { ...raw.parameters, ...parameters } })
    for (const bad of [
      { ...raw, id: "another" }, { ...raw, version: 2 }, { ...raw, format: "foldy/ols/2" },
      { ...raw, covariance: "classical" }, { ...raw, report: { n: 3, dropped: 0 } },
      { ...raw, intercept: false }, { ...raw, confidence: 0.8 }, change({ unit: 0 }), change({ residual: -1 }),
      change({ residual: Number.MIN_VALUE }), change({ beta: [1, 2] }), change({ beta: [1, 2, Infinity] }),
      change({ features: raw.parameters.features.toReversed() }),
      change({ covariance: [[1]] }), change({ covariance: [[1, 2, 0], [2, 1, 0], [0, 0, 1]] }),
      change({ covariance: [[1, 0, 0], [1, 1, 0], [0, 0, 1]] }),
    ]) {
      expect(yield* Effect.flip(Schema.decodeUnknownEffect(Sales.Fitted)(bad))).toMatchObject({ _tag: "SchemaError" })
    }
    for (const bad of ["{", JSON.stringify(original)]) {
      expect(yield* Effect.flip(Schema.decodeUnknownEffect(SalesJson)(bad))).toMatchObject({ _tag: "SchemaError" })
    }
    for (const change of ["price", "target"]) {
      const Revised = Stats.Ols("side-b/Sales", {
        version: 1, requires: { visitors: Schema.Number, price: Schema.Number }, trainOnly: { copies: Schema.Number },
        covariance: "HC3", response: $ => change === "target" ? $.copies.mul(2) : $.copies,
        predictors: $ => ({ traffic: $.visitors, price: change === "price" ? $.price.div(100) : $.price }),
      })
      expect(yield* Effect.flip(Schema.decodeUnknownEffect(Revised.Fitted)(raw))).toMatchObject({ _tag: "SchemaError" })
      expect(yield* Effect.flip(Schema.encodeUnknownEffect(Revised.Fitted)(original))).toMatchObject({ _tag: "SchemaError" })
    }
  }))

  it.effect("respects missing rows, limits and no-intercept fits, including zero covariance", () => Effect.gen(function*() {
    const options = {
      version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.NullOr(Schema.Number) },
      intercept: false, confidence: 0.9,
    } as const
    const Line = Stats.Ols("test/line", { ...options, response: $ => $.y, predictors: $ => ({ x: $.x }) })
    const data = Frame.fromRows([{ x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: null }])
    const fit = yield* Line.fit(data)
    const restored = Schema.decodeSync(Line.Fitted)(Schema.encodeSync(Line.Fitted)(fit))
    expect(restored).toMatchObject({ n: 2, dropped: 1, intercept: null, residualStdError: 0, aic: null })
    const point = yield* Stats.estimate(restored, { predictors: { x: 5 }, interval: "prediction" })
    expect(point.estimate).toBeCloseTo(10, 12)
    expect(point.confidenceInterval).toEqual({ level: 0.9, lower: point.estimate, upper: point.estimate })
    const Strict = Stats.Ols("test/strict", { ...options, response: $ => $.y, predictors: $ => ({ x: $.x }), missing: "fail" })
    expect(yield* Effect.flip(Strict.fit(data))).toMatchObject({ reason: "InvalidObservation" })
    const Small = Stats.Ols("test/small", { ...options, response: $ => $.y, predictors: $ => ({ x: $.x }), maxRows: 2 })
    expect(yield* Effect.flip(Small.fit(data))).toMatchObject({ _tag: "OutputLimitExceeded" })
  }))

  it.effect("captures pure row formulas once and rejects selector mistakes before acquiring the source", () => Effect.gen(function*() {
    let calls = 0, reads = 0
    const input = Frame.fromEffect(Effect.sync(() => {
      reads++
      return [{ flags: { key: 1n }, x: 1, y: 1 }, { flags: { key: 2n }, x: 2, y: 2 }, { flags: { key: 3n }, x: 3, y: 3 }]
    }))
    const options = {
      version: 1, requires: { x: Schema.Number, flags: Schema.Struct({ key: Schema.BigInt }) }, trainOnly: { y: Schema.Number },
    } as const
    const Signed = Stats.Ols("test/signed", {
      ...options, response: $ => $.y,
      predictors: $ => {
        calls++
        return { x: Frame.ifElse($.flags.key.isIn([1n, 2n]), $.x, $.x.mul(-1)) }
      },
    })
    const run = Signed.fit(input)
    expect(reads).toBe(0)
    const first = yield* run
    yield* run
    Schema.decodeSync(Signed.Fitted)(Schema.encodeSync(Signed.Fitted)(first))
    expect(calls).toBe(1)
    expect(reads).toBe(2)
    const Broken = Stats.Ols("test/invalid", {
      ...options, predictors: () => { throw new Error("failed") }, response: $ => $.y,
    })
    expect(yield* Effect.flip(Broken.fit(input))).toMatchObject({ reason: "SelectorFailed" })
    const Leaking = Stats.Ols("test/leak", {
      ...options, response: $ => $.y,
      // @ts-expect-error Simulate a JavaScript caller reading a training-only value.
      predictors: $ => ({ wrong: $.y }),
    })
    expect(yield* Effect.flip(Leaking.fit(input))).toMatchObject({ reason: "InvalidArgument" })
    expect(reads).toBe(2)
  }))

  it.effect("retains Poisson duration in the fitted expression and restores binomial models", () => Effect.gen(function*() {
    const rates = (minutes: boolean) => Stats.Glm("test/rates", {
      version: 1, family: "poisson",
      requires: { x: Schema.Number, q: Schema.Number, hours: Schema.Number }, trainOnly: { y: Schema.Number },
      response: $ => $.y, predictors: $ => ({ time: $.x, queue: $.q }), exposure: $ => minutes ? $.hours.div(60) : $.hours,
    })
    const Rates = rates(false)
    const counts = yield* Stats.fit(sample, Rates)
    const data = Schema.encodeSync(Rates.Fitted)(counts)
    expect(yield* Effect.flip(Schema.decodeUnknownEffect(rates(true).Fitted)(data))).toMatchObject({ _tag: "SchemaError" })
    const overflow = { ...data, report: { ...data.report, logLikelihood: -Number.MAX_VALUE } }
    expect(yield* Effect.flip(Schema.decodeUnknownEffect(Rates.Fitted)(overflow))).toMatchObject({ _tag: "SchemaError" })
    const restored = Schema.decodeSync(rates(false).Fitted)(data)
    expect(restored.hasExposure).toBe(true)
    expect(restored.coefficients).toEqual(counts.coefficients)
    const query = yield* Rates.predict(future).pipe(Effect.provideService(Rates.Current, restored))
    const [order] = yield* Frame.collect(query)
    const point = yield* Stats.estimate(counts, { predictors: { time: 13, queue: 2 }, exposure: 3 })
    expect(order!.prediction).toBeCloseTo(point.estimate, 10)
    close((yield* Frame.collect(restored.predict(sample))).map(x => x.prediction), reference.regression.rates.fitted, 8)
    class Group extends Stats.Glm("test/group", {
      version: 1, family: "binomial", as: "probability",
      requires: { x: Schema.Number, q: Schema.Number }, trainOnly: { group: Schema.Boolean },
      response: $ => $.group, predictors: $ => ({ time: $.x, queue: $.q }),
    }) {}
    const fit = yield* Group.fit(sample)
    const loaded = Schema.decodeSync(Group.Fitted)(Schema.encodeSync(Group.Fitted)(fit))
    close((yield* Frame.collect(loaded.predict(sample))).map(x => x.probability), reference.regression.binomial.fitted, 8)
    expect(loaded.coefficients).toEqual(fit.coefficients)
    expect(loaded.logLikelihood).toBe(fit.logLikelihood)
  }))

  it.effect("projects all saved PCA axes without training keys, or selects one with Stats.project", () => Effect.gen(function*() {
    const axes: ["first", "second"] = ["first", "second"]
    class Profile extends Stats.Pca("test/Profile", {
      version: 1, requires: { x: Schema.Number, q: Schema.Number }, trainOnly: { id: Schema.Number },
      columns: $ => ({ a: $.x, b: $.q }), axes, rowOrder: ["id"], maxRows: 12,
    }) {}
    const fit = yield* sample.pipe(Stats.fit(Profile))
    axes.pop() // Modifying the caller's array must not change the prepared declaration.
    const raw = Schema.encodeSync(Profile.Fitted)(fit)
    const restored = Schema.decodeSync(Profile.Fitted)(raw)
    const query = yield* Profile.project(future).pipe(Effect.provideService(Profile.Current, restored))
    const actual = yield* Frame.collect(query)
    expect(actual[0]!.second).toBeTypeOf("number")
    expect(actual).toEqual(yield* future.pipe(fit.project, Frame.collect))
    expect(actual[0]!.first).toBe((yield* Frame.collect(Stats.project(restored, future, { axes: ["first"] })))[0]!.first)
    expect(restored.axes).toEqual(fit.axes)
    for (const bad of [
      { ...raw, axes: raw.axes.toReversed() }, { ...raw, features: raw.features.toReversed() },
      { ...raw, axes: [raw.axes[0], { name: "second", loadings: raw.axes[0]!.loadings }] }, { ...raw, spectrum: [3, 0] },
      { ...raw, axes: [{ name: "first", loadings: [Number.MAX_VALUE, 0] }, raw.axes[1]] },
    ]) {
      expect(yield* Effect.flip(Schema.decodeUnknownEffect(Profile.Fitted)(bad))).toMatchObject({ _tag: "SchemaError" })
    }
  }))
})
