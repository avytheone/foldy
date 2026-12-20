# Prediction

`@foldy/forecast` · type

One future observation. `horizon` is its one-based lead, `time` is `lastTime + horizon * step`. `prediction` is the point estimate and `lower` and `upper` bound a central prediction interval.

```ts
import type { Prediction } from "@foldy/forecast"
```

## TypeScript

```ts
interface Prediction extends Interval {
    readonly time: number;
    readonly horizon: number;
}
```

```ts
prediction: number
confidence: number
stdError: number | null
lower: number | null
upper: number | null
```

- [`Prediction.time`](/foldy/docs/reference/forecast/Prediction/#member-time) — Numeric key of the predicted observation. In a backtest this is the original held-out key.
- [`Prediction.horizon`](/foldy/docs/reference/forecast/Prediction/#member-horizon) — One-based lead. A value of 2 means the second observation after the forecast origin.
- [`Prediction.prediction`](/foldy/docs/reference/forecast/Prediction/#member-prediction) — Point forecast for this single step in the original value units.
- [`Prediction.stdError`](/foldy/docs/reference/forecast/Prediction/#member-stdError) — Modeled error scale at this lead, or `null` without a residual scale. Its growth with the horizon depends on the method.
- [`Prediction.confidence`](/foldy/docs/reference/forecast/Prediction/#member-confidence) — Requested nominal coverage for this interval. Measure actual coverage on held-out observations.
- [`Prediction.lower`](/foldy/docs/reference/forecast/Prediction/#member-lower) — Prediction minus the normal critical value times `stdError`. Can be negative even for counts. Absent scale gives `null`.
- [`Prediction.upper`](/foldy/docs/reference/forecast/Prediction/#member-upper) — Prediction plus the same margin. Both bounds equal the prediction for a zero standard error.

### Supporting types

```ts
interface Interval {
    readonly prediction: number;
    readonly confidence: number;
    readonly stdError: number | null;
    readonly lower: number | null;
    readonly upper: number | null;
}
```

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

Intervals assume independent normal innovations with constant variance. If the residual scale cannot be estimated, `stdError`, `lower` and `upper` are null. A zero scale gives coincident limits. Predictions are never rounded or clipped.

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

[`PredictOptions`](/foldy/docs/reference/forecast/PredictOptions.md) · [`FittedForecast`](/foldy/docs/reference/forecast/FittedForecast.md) · [`ForecastTotal`](/foldy/docs/reference/forecast/ForecastTotal.md) · [`CheckedPrediction`](/foldy/docs/reference/forecast/CheckedPrediction.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/predict.ts#L17)
