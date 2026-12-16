import { Frame } from "@foldy/frame"
import { Effect, Layer, Schema } from "effect"
import { Stats } from "@foldy/stats"

export const sales = Frame.fromRows([
  { visitors: 20, price: 18, copies: 6 }, { visitors: 20, price: 22, copies: 4 },
  { visitors: 30, price: 18, copies: 9 }, { visitors: 30, price: 22, copies: 5 },
  { visitors: 40, price: 18, copies: 11 }, { visitors: 40, price: 22, copies: 8 },
])
export const upcoming = Frame.fromRows([
  { slot: "early", visitors: 25, price: 20 },
  { slot: "late", visitors: 35, price: 20 },
])

export class Sales extends Stats.Ols("side-b/Sales", {
  version: 1,
  as: "expectedSales",
  requires: { visitors: Schema.Number, price: Schema.Number },
  trainOnly: { copies: Schema.Number },
  response: $ => $.copies,
  predictors: $ => ({ traffic: $.visitors, price: $.price }),
  covariance: "HC3",
}) {}

export const forecast = Effect.gen(function*() {
  const model = yield* Sales.fit(sales)
  return yield* Frame.collect(model.predict(upcoming))
})

export const SalesJson = Schema.fromJsonString(Sales.Fitted)
export const train = Effect.gen(function*() {
  const model = yield* Sales.fit(sales)
  return yield* Schema.encodeEffect(SalesJson)(model)
})

export const load = (text: string) =>
  Layer.effect(Sales.Current, Schema.decodeUnknownEffect(SalesJson)(text))

export const serve = Sales.predict(upcoming).pipe(Effect.flatMap(Frame.collect))

if (import.meta.main) {
  const json = await Effect.runPromise(train.pipe(Effect.provide(Frame.local)))
  const result = await Effect.runPromise(serve.pipe(Effect.provide(load(json)), Effect.provide(Frame.local)))
  console.table(result)
}
