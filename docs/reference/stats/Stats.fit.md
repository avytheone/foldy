# Stats.fit

`@foldy/stats` · function

Run the `fit` method of a declaration in either argument order supported by a frame pipeline. The definition fixes the training row and the inferred model type.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.fit(data, Model)
data.pipe(Stats.fit(Model))
Model.fit(data)
```

Result `Analysis<M, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

const read = Effect.gen(function* () {
  const model = yield* data.pipe(Stats.fit(Cost))
  const next = Frame.fromRows([{ x: 5 }])
  const plan = yield* Cost.predict(next).pipe(
    Effect.provideService(Cost.Current, model),
  )
  const rows = yield* Frame.collect(plan)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

### Direct call

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Stats.fit(data, Cost)
  const next = Frame.fromRows([{ x: 5 }])
  const plan = yield* Cost.predict(next).pipe(
    Effect.provideService(Cost.Current, model),
  )
  const rows = yield* Frame.collect(plan)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

### Expected output of either program

```json
[10.5]
```

## Behavior

`Model.fit(frame)` returns an Analysis. Each run reads the frame with its executor and fits in memory. `Model.Fitted` is a Schema codec. Accessing it prepares the formula synchronously and can throw for invalid settings. The fit path reports preparation errors through Effect.

The declaration controls minimum rows, missing data and fitting errors. Training does not install the result as `Current`. Pass the value explicitly or supply the appropriate service.

## TypeScript

Overload 1

```ts
<A extends object, M>(definition: Definition<A, M>): <E, R>(frame: Frame<A, E, R>) => Analysis<M, E, R>
```

Overload 2

```ts
<A extends object, M, E, R>(frame: Frame<A, E, R>, definition: Definition<A, M>): Analysis<M, E, R>
```

## See also

- [Fit, save and load a model](/foldy/docs/fit-and-save.md)

[`ModelDefinition`](/foldy/docs/reference/stats/ModelDefinition.md) · [`Definition`](/foldy/docs/reference/stats/adapter/Definition.md) · [`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Stats.Pca`](/foldy/docs/reference/stats/Stats.Pca-model.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L17)
