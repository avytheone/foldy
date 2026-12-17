import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"
import { Effect, Schema } from "effect"
import { expect, test } from "vitest"
import { association, inStock, interval, Offer, offers, prices } from "../examples/offer-prices.ts"
import { Sales, sales, upcoming } from "../examples/sales.ts"
import { rows, table } from "./fixtures.ts"
import saved from "./sales-v1.json" with { type: "json" }

const price = Offer.optic("price")
const copies = Offer.optic($ => $.copies)
const shop = Frame.field(Offer, "shop")
const available = Frame.fromRows(offers).pipe(Frame.select(inStock))

test("standalone analyses bind to the current frame and keep complete pairs", async () => {
  const check = Effect.gen(function*() {
    const stats = yield* available.pipe(prices)
    expect(stats).toMatchObject({ n: 6, dropped: 1, mean: 21 })
    expect(yield* Stats.describe(available, price)).toEqual(stats)
    expect(yield* Stats.describe(available, { value: price.read })).toEqual(stats)
    expect(yield* Stats.describe(available, { value: price, ddof: 0 })).toEqual(
      yield* available.pipe(Stats.describe({ value: $ => $.price, ddof: 0 })),
    )
    expect(yield* available.pipe(association)).toEqual(yield* Stats.correlation(available, { x: $ => $.price, y: $ => $.copies }))
    const changed = available.pipe(Frame.update(price.when(p => p.gte(20)), p => p.sub(2)), Frame.select(price))
    expect((yield* changed.pipe(prices)).mean).toBeCloseTo(118 / 6)
    expect(yield* available.pipe(prices)).toEqual(stats)
    const strict = Stats.describe({ value: price, missing: "fail" })
    expect(yield* Effect.flip(available.pipe(strict))).toMatchObject({ reason: "InvalidObservation", column: "value", row: 4 })
    expect(yield* Effect.flip(Stats.describe(available, { value: price, maxRows: 6 }))).toMatchObject({ _tag: "OutputLimitExceeded" })
    const resample = yield* available.pipe(interval)
    const measured = yield* available.pipe(Frame.requireValues("price"), Frame.collect)
    expect(resample).toMatchObject({ ...yield* interval(measured), n: 6, dropped: 1, clusters: 3 })
    expect(yield* Stats.bootstrapMean(measured, { value: price, clusterBy: shop.read })).toEqual(
      yield* Stats.bootstrapMean(measured, { value: row => row.price, clusterBy: row => row.shop }),
    )
  })
  await Effect.runPromise(check.pipe(Effect.provide(Frame.local)))
})

test("fields, callbacks and calculated features can share one analysis", async () => {
  const Sample = Schema.Struct({ x: Schema.Number, y: Schema.Number, group: Schema.Boolean, time: Schema.Int }).pipe(Selection.withOptics)
  const x = Sample.optic("x"), y = Sample.optic("y"), group = Sample.optic("group"), time = Sample.optic("time")
  const series = Frame.fromRows(rows.map((row, i) => ({ ...row, time: i })))
  const check = Effect.gen(function*() {
    expect(yield* table.pipe(Stats.tTest(y))).toEqual(yield* Stats.tTest(table, { value: $ => $.y }))
    expect((yield* table.pipe(Stats.empirical(x))).cdf(5)).toBe((yield* Stats.empirical(table, { value: x.read })).cdf(5))
    expect(yield* Stats.jarqueBera(table, x)).toEqual(yield* table.pipe(Stats.jarqueBera({ value: x.read })))
    expect(yield* Stats.independentTTest(table, { value: y, group })).toEqual(
      yield* Stats.independentTTest(table, { value: $ => $.y, group: $ => $.group }),
    )
    expect(yield* Stats.anova(available, { value: price, group: shop })).toEqual(
      yield* Stats.anova(available, { value: price.read, group: shop.read }),
    )
    expect(yield* Stats.binomialTest(table, { success: group, probability: 0.5 })).toEqual(
      yield* table.pipe(Stats.binomialTest({ success: $ => $.group, probability: 0.5 })),
    )
    expect((yield* Stats.fitDistribution(table, { family: "bernoulli", value: group })).parameters).toEqual(
      (yield* Stats.fitDistribution(table, { family: "bernoulli", value: group.read })).parameters,
    )
    expect(yield* Stats.autocorrelation(series, { time, value: y, lags: 2 })).toEqual(
      yield* series.pipe(Stats.autocorrelation({ time: $ => $.time, value: $ => $.y, lags: 2 })),
    )
    expect(yield* Stats.correlationMatrix(table, { columns: { a: x, b: $ => $.y.mul(2) } })).toEqual(
      yield* Stats.correlationMatrix(table, { columns: $ => ({ a: $.x, b: $.y.mul(2) }) }),
    )
    const { diagnostics } = yield* Stats.olsInfluence(series, { key: time, response: y, predictors: { x } })
    expect((yield* Frame.collect(diagnostics)).map(r => r.key)).toEqual(rows.map((_, i) => i))
    const model = yield* Stats.pca(series, { columns: { a: x, b: y }, rowOrder: [time], axes: ["first"] })
    expect(yield* table.pipe(Stats.project(model, { columns: { a: x, b: y }, axes: ["first"] }), Frame.collect))
      .toEqual(yield* table.pipe(Stats.project(model, { columns: $ => ({ a: $.x, b: $.y }), axes: ["first"] }), Frame.collect))
  })
  await Effect.runPromise(check.pipe(Effect.provide(Frame.local)))
})

test("adopting field optics preserves model snapshots, formulas and predictions", async () => {
  const Shift = Schema.Struct({ visitors: Schema.Number, price: Schema.Number }).pipe(Selection.withOptics)
  const visitors = Shift.optic("visitors")
  const ask = Shift.optic("price")
  class UsingFields extends Stats.Ols("side-b/Sales", {
    version: 1, as: "expectedSales", requires: Shift.fields, trainOnly: { copies: Schema.Number },
    response: copies, predictors: { traffic: visitors, price: ask }, covariance: "HC3",
  }) {}
  const check = Effect.gen(function*() {
    const fit = yield* UsingFields.fit(sales)
    const original = yield* Sales.fit(sales)
    expect(Schema.encodeSync(UsingFields.Fitted)(fit)).toEqual(Schema.encodeSync(Sales.Fitted)(original))
    const restored = Schema.decodeUnknownSync(UsingFields.Fitted)(saved)
    expect(yield* upcoming.pipe(restored.predict, Frame.collect)).toEqual(yield* upcoming.pipe(original.predict, Frame.collect))
    const rebound = Stats.predict(restored, upcoming, { as: "expectedSales", predictors: { traffic: visitors, price: $ => $.price } })
    expect(yield* Frame.collect(rebound)).toEqual(yield* upcoming.pipe(original.predict, Frame.collect))
  })
  await Effect.runPromise(check.pipe(Effect.provide(Frame.local)))
})

test("errors in named selectors surface before the source is acquired", async () => {
  let reads = 0
  const input = Frame.fromEffect(Effect.sync(() => { reads++; return offers }))
  const cause = new Error("unavailable")
  const check = Effect.gen(function*() {
    const invalid = Stats.ols(input, { response: copies, predictors: { price, broken: () => { throw cause } } })
    expect(yield* Effect.flip(invalid)).toMatchObject({ _tag: "StatsError", reason: "SelectorFailed", cause })
    // @ts-expect-error Exercise untyped callers too.
    const malformed = Stats.describe(input, { value: { name: "price" } })
    expect(yield* Effect.flip(malformed)).toMatchObject({ _tag: "StatsError", reason: "InvalidArgument" })
    expect(reads).toBe(0)
  })
  await Effect.runPromise(check.pipe(Effect.provide(Frame.local)))
})
