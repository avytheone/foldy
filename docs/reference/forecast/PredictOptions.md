# PredictOptions

`@foldy/forecast` · type

Choose how far ahead to predict and how much probability the prediction interval should cover. Invalid settings yield `InvalidArgument`.

```ts
import type { PredictOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface PredictOptions {
    readonly horizon: number;
    readonly confidence?: number;
}
```

- [`PredictOptions.horizon`](/foldy/docs/reference/forecast/PredictOptions/#member-horizon) — Number of future observations, an integer from 1 to 4,294,967,295. On a weekly grid 7 means seven weeks.
- [`PredictOptions.confidence`](/foldy/docs/reference/forecast/PredictOptions/#member-confidence) — Central prediction interval level, strictly between 0 and 1. Default `0.95`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type FittedForecast, type Prediction, type PredictOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}

const read = Effect.gen(function* () {
  const model: FittedForecast<"lab/Demand", 1, "naive"> = yield* Demand.fit(data)
  const options: PredictOptions = { horizon: 2, confidence: 0.9 }
  const future = yield* model.predict(options)
  const rows: readonly Prediction[] = yield* Frame.collect(future)
  const total = yield* model.total(options)
  return { daily: rows.map(p => [p.time, p.horizon, p.prediction]), sum: total.prediction }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
{"daily":[[7,1,6],[8,2,6]],"sum":12}
```

## Behavior

The requested row path occupies memory proportional to the horizon. If future numeric keys cannot represent the spacing, the request fails with `NumericRange`. Use the total operation when only the sum matters.

Intervals assume independent normal innovations with constant variance. If the residual scale cannot be estimated, `stdError`, `lower` and `upper` are null. A zero scale gives coincident limits. Predictions are never rounded or clipped.

## See also

- [Forecast API](/foldy/docs/forecast-api.md)

[`Prediction`](/foldy/docs/reference/forecast/Prediction.md) · [`ForecastTotal`](/foldy/docs/reference/forecast/ForecastTotal.md) · [`BacktestOptions`](/foldy/docs/reference/forecast/BacktestOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L33)
