# Train, save and serve a model

Restore Sales.Fitted and provide it through Sales.Current. The two shifts get estimates of 6.04 and 8.29 without any sales labels.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/sales.ts
```

[stats/examples/sales.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/sales.ts)

```ts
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
```

A model captures a pattern in observations. Regression learns to estimate a response from known conditions. Principal component analysis finds directions of variation across features without a target response.

[Declare a model once](/foldy/docs/models.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
