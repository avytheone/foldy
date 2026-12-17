import { expect, layer } from "@effect/vitest"
import { Forecast, type ForecastModel, type Method } from "@foldy/forecast"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import type { Analysis } from "@foldy/stats"
import { Effect, Schema } from "effect"
import { candidates, schedule } from "../examples/backtest.ts"
import { history, sales } from "../examples/relay.ts"
import { daily, through, volume, week11, Weekly } from "../examples/week-11.ts"

const settings = { ...daily, version: 1 } as const
type Model<I extends string, K extends Method> = ForecastModel<I, 1, { day: number; copies: number }, K>

layer(Frame.local)("Forecast field inputs", it => {
  it.effect("all nine methods preserve callback snapshots, predictions and rolling errors", () => Effect.gen(function*() {
    const compare = Effect.fnUntraced(function*<I extends string, K extends Method>(original: Model<I, K>, fields: Model<I, K>) {
      const baseline = yield* original.fit(history)
      const trained = yield* history.pipe(Forecast.fit(fields))
      const saved = Schema.encodeSync(original.Fitted)(baseline)
      expect(Schema.encodeSync(fields.Fitted)(trained)).toEqual(saved)
      const restored = Schema.decodeSync(fields.Fitted)(saved)
      expect(yield* restored.total(schedule)).toEqual(yield* baseline.total(schedule))
      expect(yield* Frame.collect(yield* restored.predict(schedule))).toEqual(yield* Frame.collect(yield* baseline.predict(schedule)))
      const before = yield* Forecast.backtest(history, original, schedule)
      const after = yield* history.pipe(Forecast.backtest(fields, schedule))
      expect(after.metrics).toEqual(before.metrics)
      expect(after.totalMetrics).toEqual(before.totalMetrics)
      expect(yield* Frame.collect(after.predictions)).toEqual(yield* Frame.collect(before.predictions))
    })
    yield* compare(candidates.mean, Forecast.Mean(candidates.mean.id, settings))
    yield* compare(candidates.naive, Forecast.Naive(candidates.naive.id, settings))
    yield* compare(candidates.drift, Forecast.Drift(candidates.drift.id, settings))
    yield* compare(candidates.movingAverage, Forecast.MovingAverage(candidates.movingAverage.id, { ...settings, window: 7 }))
    yield* compare(candidates.seasonalNaive, Forecast.SeasonalNaive(candidates.seasonalNaive.id, { ...settings, period: 7 }))
    yield* compare(candidates.ses, Forecast.Ses(candidates.ses.id, settings))
    yield* compare(candidates.holt, Forecast.Holt(candidates.holt.id, { ...settings, damping: 0.95 }))
    yield* compare(candidates.holtWinters, Forecast.HoltWinters(candidates.holtWinters.id, { ...settings, period: 7 }))
    yield* compare(candidates.arima, Forecast.Arima(candidates.arima.id, { ...settings, order: [1, 1, 1] }))
  }))

  it.effect("shares fields with selections and Stats and reuses a mixed formula without capturing a source", () => Effect.gen(function*() {
    expect(yield* week11).toEqual({ n: 70, mean: 221 / 70, from: 71, to: 77, expected: 33 })
    const { requires, time, value } = daily
    let calls = 0
    const mixed = Forecast.series({ requires, time, value: $ => { calls++; return $.copies.mul(2) } })
    expect(mixed.time).toBe(time)
    const twice = Forecast.Naive("test/twice", { ...mixed, version: 1 })
    const shifted = Forecast.Naive("test/shifted", { requires, time: $ => $.day.mul(2), value, version: 1, step: 2 })
    const sample = history.pipe(Frame.select(through(70)))
    const pending = twice.fit(sample)
    expect(calls).toBe(0)
    expect((yield* pending).parameters.last).toBe(10)
    expect((yield* twice.fit(history)).parameters.last).toBe(12)
    yield* twice.backtest(sample, schedule)
    expect(calls).toBe(1)
    const next = yield* (yield* shifted.fit(sample)).total({ horizon: 1 })
    expect(next).toMatchObject({ startTime: 142, prediction: 5 })
    const adjusted = sample.pipe(Frame.update(value.when(n => n.gt(0)), n => n.mul(2)))
    expect((yield* adjusted.pipe(volume)).mean).toBe(442 / 70)
    expect((yield* (yield* Weekly.fit(adjusted)).total(schedule)).prediction).toBe(66)
  }))

  it.effect("checks field bindings before reading and keeps the regular series contract", () => Effect.gen(function*() {
    let reads = 0
    const input = Frame.fromEffect(Effect.sync(() => { reads++; return sales }))
    const extra = Frame.field(Schema.Struct({ other: Schema.Number }), "other")
    const invalid = [
      // @ts-expect-error Test undeclared fields passed from JavaScript.
      Forecast.Naive("test/extra", { ...settings, value: extra }),
      // @ts-expect-error An optic lens by itself is not a forecast input.
      Forecast.Naive("test/lens", { ...settings, time: daily.time.lens }),
      // @ts-expect-error A read property alone is not a field.
      Forecast.Naive("test/fake", { ...settings, value: { read: daily.value.read } }),
    ]
    for (const model of invalid) {
      const attempt: Analysis<unknown, never, never> = model.fit(input)
      expect(yield* Effect.flip(attempt)).toMatchObject({ reason: "InvalidArgument" })
      expect(yield* Effect.flip(model.backtest(input, schedule))).toMatchObject({ reason: "InvalidArgument" })
    }
    const cause = new Error("formula")
    const broken = Forecast.Mean("test/broken", { ...settings, time: () => { throw cause } })
    expect(yield* Effect.flip(broken.fit(input))).toMatchObject({ reason: "SelectorFailed", cause })
    expect(reads).toBe(0)
    const limit = Forecast.Naive("test/limit", { ...settings, maxRows: 83 })
    expect(yield* Effect.flip(limit.fit(input))).toMatchObject({ _tag: "OutputLimitExceeded" })
    const Sample = Schema.Struct({ t: Schema.NullOr(Schema.Number), n: Schema.NullOr(Schema.Number) }).pipe(Selection.withOptics)
    const model = Forecast.Naive("test/missing", {
      version: 1, requires: Sample.fields, time: Sample.optic("t"), value: Sample.optic("n"),
    })
    for (const row of [{ t: null, n: 2 }, { t: 2, n: null }, { t: 1, n: 2 }, { t: 3, n: 2 }]) {
      const history = Frame.fromRows([{ t: 1, n: 1 }, row])
      expect(yield* Effect.flip(model.fit(history))).toMatchObject({ reason: "InvalidObservation" })
      expect(yield* Effect.flip(model.backtest(history, { initial: 1, horizon: 1 }))).toMatchObject({ reason: "InvalidObservation" })
    }
  }))
})
