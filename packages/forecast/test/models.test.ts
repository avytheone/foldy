import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastModel, type Method } from "@foldy/forecast"
import type { Analysis } from "@foldy/stats"
import { Effect, Layer, Schema } from "effect"
import { candidates, schedule } from "../examples/backtest.ts"
import { Demand } from "../examples/components.ts"
import { load, order, Plan, save } from "../examples/next-week.ts"
import { daily, history, LastWeek, sales } from "../examples/relay.ts"
import { options, table } from "./fixtures.ts"

const forecast = { horizon: 11, confidence: 0.8 }

layer(Frame.local)("Forecast model lifecycle", it => {
  it.effect("field selectors reuse ordinary bindings without requiring the rest of the record", () => Effect.gen(function*() {
    const Receipt = Schema.Struct({ day: Schema.Int, copies: Schema.Int, title: Schema.String })
    const day = Frame.field(Receipt, "day")
    const copies = Frame.field(Receipt, "copies")
    const equivalent = Forecast.SeasonalNaive(LastWeek.id, {
      ...daily, version: 1, period: 7, time: day.read, value: copies.read,
    })
    const model = yield* equivalent.fit(history.pipe(Frame.select(day, copies)))
    const saved = Schema.encodeSync(equivalent.Fitted)(model)
    const restored = Schema.decodeSync(LastWeek.Fitted)(saved)
    const baseline = yield* LastWeek.fit(history)
    expect(yield* restored.total(forecast)).toEqual(yield* baseline.total(forecast))
  }))

  it.effect("round-trips each declaration without a source or training services", () => Effect.gen(function*() {
    const run = Effect.fnUntraced(function*<I extends string, K extends Method>(
      model: ForecastModel<I, 1, { day: number; copies: number }, K>,
    ) {
      const fit = yield* Frame.withMaterialized(history, snapshot => model.fit(snapshot))
      const json = Schema.fromJsonString(model.Fitted)
      const text = yield* Schema.encodeEffect(json)(fit)
      const copy = yield* Schema.decodeUnknownEffect(json)(text)
      expect(Object.isFrozen(copy.parameters)).toBe(true)
      expect(yield* Schema.encodeEffect(json)(copy)).toBe(text)
      expect(text).not.toContain("copies")
      expect(text).not.toContain("selector")
      const expected = yield* fit.total(forecast)
      expect(yield* model.total(forecast).pipe(Effect.provide(Layer.succeed(model.Current, copy)))).toEqual(expected)
      const future = yield* model.predict(forecast).pipe(Effect.provideService(model.Current, copy))
      expect(yield* Frame.collect(future)).toEqual(yield* Frame.collect(yield* fit.predict(forecast)))
    })
    yield* Effect.all([
      run(candidates.naive), run(candidates.mean), run(candidates.movingAverage), run(candidates.drift),
      run(candidates.seasonalNaive), run(candidates.ses), run(candidates.holt), run(candidates.holtWinters), run(candidates.arima),
    ])
    const zero = Forecast.Arima("zero", { ...options, order: [0, 0, 0], constant: false })
    const saved = Schema.encodeSync(zero.Fitted)(yield* zero.fit(table([7])))
    expect(Schema.decodeSync(zero.Fitted)(saved).residualStdError).toBe(7)
  }))

  it.effect("rejects incompatible, damaged or wrongly bound snapshots before supplying Current", () => Effect.gen(function*() {
    const fit = yield* history.pipe(Forecast.fit(Demand))
    const data = Schema.encodeSync(Demand.Fitted)(fit)
    const change = (params: object) => ({ ...data, parameters: { ...data.parameters, ...params } })
    for (const bad of [
      { ...data, version: 2 }, { ...data, step: 7 }, { ...data, bindings: "wrong" }, { ...data, id: "another" },
      { ...data, format: "foldy/forecast/2" }, { ...data, n: 14 }, { ...data, n: 2.5 }, { ...data, residualStdError: -1 },
      { ...data, lastTime: Infinity }, { ...data, residualStdError: null }, change({ alpha: -0.5 }),
      change({ season: [1, 2, 3] }), change({ damping: 0.95 }), change({ alpha: 0.8, gamma: 0.9 }),
      change({ method: "mean" }), change({ slope: NaN }),
    ]) {
      expect(yield* Effect.flip(Schema.decodeUnknownEffect(Demand.Fitted)(bad))).toMatchObject({ _tag: "SchemaError" })
    }
    for (const updated of [
      Forecast.HoltWinters(Demand.id, { ...daily, version: 1, period: 7, value: $ => $.copies.mul(2) }),
      Forecast.HoltWinters(Demand.id, { ...daily, version: 1, period: 7, alpha: 0.1 }),
      Forecast.HoltWinters(Demand.id, { ...daily, version: 1, period: 6 }),
    ]) {
      expect(yield* Effect.flip(Schema.decodeUnknownEffect(updated.Fitted)(data))).toMatchObject({ _tag: "SchemaError" })
      expect(yield* Effect.flip(Schema.encodeUnknownEffect(updated.Fitted)(fit))).toMatchObject({ _tag: "SchemaError" })
    }
    expect(yield* Effect.flip(Schema.decodeUnknownEffect(Schema.fromJsonString(Demand.Fitted))(JSON.stringify(fit)))).toMatchObject({ _tag: "SchemaError" })
    const model = candidates.arima
    const raw = Schema.encodeSync(model.Fitted)(yield* model.fit(history))
    for (const params of [{ ar: [1] }, { ma: [-1.01] }, { anchors: [] }, { observations: [] }, { innovations: [] }, { intercept: 3 }]) {
      const invalid = { ...raw, parameters: { ...raw.parameters, ...params } }
      expect(yield* Effect.flip(Schema.decodeUnknownEffect(model.Fitted)(invalid))).toMatchObject({ _tag: "SchemaError" })
    }
  }))

  it.effect("uses explicit model versions, independent concurrent fits and the shop's inventory rule", () => Effect.gen(function*() {
    const text = yield* save
    const plan = yield* Schema.decodeUnknownEffect(Plan)(text)
    expect(plan.daily.parameters.method).toBe("holtWinters")
    expect(plan.weekly.parameters.method).toBe("arima")
    const summary = yield* order.pipe(Effect.provide(load(text)))
    expect(summary.days).toHaveLength(7)
    expect(summary.days[5]!.prediction).toBeCloseTo(9.55, 2)
    expect(summary.expected).toBeCloseTo(39.05, 2)
    expect(summary.lower).toBeCloseTo(26.62, 2)
    expect(summary.upper).toBeCloseTo(51.49, 2)
    expect(summary).toMatchObject({ buy: 39, cents: 46800 })
    const run = (k: number) => LastWeek.total({ horizon: 7 }).pipe(Effect.provide(
      Layer.effect(LastWeek.Current, LastWeek.fit(table(sales.map(row => k * row.copies)))),
    ))
    const [a, b] = yield* Effect.all([run(1), run(2)], { concurrency: "unbounded" })
    expect(a.prediction).toBe(38)
    expect(b.prediction).toBe(76)
  }))

  it.effect("validates the options and expressions without acquiring the input, then compiles only once", () => Effect.gen(function*() {
    let calls = 0, reads = 0
    const source = Frame.fromEffect(Effect.sync(() => {
      reads++
      return sales
    }))
    for (const broken of [
      Forecast.Naive("step", { ...options, step: 0 }),
      Forecast.Ses("alpha", { ...options, alpha: NaN }),
      Forecast.Holt("beta", { ...options, beta: 1.1 }),
      Forecast.Holt("damping", { ...options, damping: 0 }),
      Forecast.HoltWinters("mix", { ...options, alpha: 0.8, gamma: 0.4, period: 7 }),
      Forecast.SeasonalNaive("period", { ...options, period: 1 }),
      Forecast.MovingAverage("window", { ...options, window: -1 }),
      Forecast.Arima("negative", { ...options, order: [-1, 1, 1] }),
      Forecast.Arima("intercept", { ...options, order: [1, 2, 1], constant: true }),
      Forecast.Arima("orders", { ...options, order: [10, 0, 10] }),
      // @ts-expect-error Catch undeclared fields even when called from JavaScript.
      Forecast.Naive("undeclared", { ...options, value: $ => $.future }),
    ]) {
      const attempt: Analysis<unknown, never, never> = broken.fit(source)
      expect(yield* Effect.flip(attempt)).toMatchObject({ reason: "InvalidArgument" })
    }
    const broken = Forecast.Naive("bad", { ...options, value: () => { throw new Error("bad selector") } })
    expect(yield* Effect.flip(broken.fit(source))).toMatchObject({ reason: "SelectorFailed" })
    const Plan = Forecast.Naive("test", { ...options, value: $ => { calls++; return $.copies.mul(2) } })
    const pending = Plan.fit(source)
    expect(reads).toBe(0)
    expect(calls).toBe(0)
    const model = yield* pending
    expect((yield* model.total({ horizon: 1 })).prediction).toBe(12)
    yield* Plan.backtest(source, schedule)
    expect(calls).toBe(1)
    expect(reads).toBe(2)
    expect(yield* Effect.flip(Forecast.Mean("limit", { ...options, maxRows: 83 }).fit(source)))
      .toMatchObject({ _tag: "OutputLimitExceeded" })
    const upstream = Frame.fromEffect(Effect.as(Effect.fail("unavailable" as const), sales))
    expect(yield* Effect.flip(Plan.fit(upstream))).toBe("unavailable")
  }))

  it.effect("accepts fractional ticks across zero while rejecting a missing tick near the origin", () => Effect.gen(function*() {
    const Model = Forecast.Naive("tenths", { ...options, step: 0.1 })
    const samples = Array.from({ length: 1002 }, (_, i) => ({ day: -100 + i * 0.1, copies: 1 }))
    const initial = yield* Model.fit(Frame.fromRows(samples.slice(0, 1)))
    const total = yield* initial.total({ horizon: 1001 })
    expect(total.endTime).toBeCloseTo(0.1, 12)
    const full = yield* Model.fit(Frame.fromRows(samples))
    expect(full.lastTime).toBe(total.endTime)
    const gap = Frame.fromRows(samples.filter((_, i) => i !== 1000))
    expect(yield* Effect.flip(Model.fit(gap))).toMatchObject({ reason: "InvalidObservation" })
  }))

  it.effect("orders numeric ticks, reports missing cells and distinguishes gaps, duplicates and range errors", () => Effect.gen(function*() {
    const Ticks = Forecast.Naive("ticks", {
      version: 1, requires: { x: Schema.NullOr(Schema.Number), t: Schema.NullOr(Schema.Number) },
      time: $ => $.t, value: $ => $.x, step: 0.1,
    })
    const good = yield* Ticks.fit(Frame.fromRows([{ t: 0.3, x: 7 }, { t: 0.1, x: 3 }, { t: 0.2, x: 4 }]))
    const rows = yield* Frame.collect(yield* good.predict(forecast))
    expect(rows[0]!.time).toBeCloseTo(0.4, 12)
    expect(rows[0]!.prediction).toBe(7)
    for (const row of [{ t: 0.1, x: 5 }, { t: 0.3, x: 6 }, { t: null, x: 3 }, { t: 0.2, x: null }, { t: 0.2, x: Infinity }]) {
      const data = Frame.fromRows([{ t: 0.1, x: 3 }, row])
      expect(yield* Effect.flip(Ticks.fit(data))).toMatchObject({ reason: "InvalidObservation" })
    }
    for (const args of [{ horizon: 0 }, { horizon: 2.3 }, { horizon: 2 ** 32 }, { horizon: 1, confidence: 0 }]) {
      expect(yield* Effect.flip(good.predict(args))).toMatchObject({ reason: "InvalidArgument" })
    }
    expect(yield* Effect.flip(LastWeek.fit(table([])))).toMatchObject({ reason: "InsufficientData" })
    expect(yield* Effect.flip(Demand.fit(table([1, 2, 3])))).toMatchObject({ reason: "InsufficientData" })
    const far = yield* Ticks.fit(Frame.fromRows([{ t: 1e17, x: 2 }]))
    expect(yield* Effect.flip(far.predict(forecast))).toMatchObject({ reason: "NumericRange" })
    const wide = Forecast.Naive("wide", { ...options, step: 1e308 })
    const crossing = yield* wide.fit(Frame.fromRows([{ day: -1e308, copies: 1 }]))
    expect((yield* Frame.collect(yield* crossing.predict({ horizon: 2 }))).map(r => r.time)).toEqual([0, 1e308])
    expect(yield* Effect.flip(crossing.total({ horizon: 3 }))).toMatchObject({ reason: "NumericRange" })
    const constant = table(Array<number>(12).fill(5))
    expect(yield* Effect.flip(candidates.arima.fit(constant))).toMatchObject({ reason: "ConstantSample" })
  }))
})
