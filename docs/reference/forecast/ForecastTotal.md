# ForecastTotal

`@foldy/forecast` · type

The sum over the full horizon, from the first future time through `endTime` inclusive. `prediction` is a sum. Its uncertainty accounts for shocks shared by multiple periods. Adding separate point limits would ignore that dependence.

```ts
import type { ForecastTotal } from "@foldy/forecast"
```

## TypeScript

```ts
interface ForecastTotal extends Interval {
    readonly startTime: number;
    readonly endTime: number;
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

- [`ForecastTotal.startTime`](/foldy/docs/reference/forecast/ForecastTotal/#member-startTime) — First time key in the sum, one step after the training series.
- [`ForecastTotal.endTime`](/foldy/docs/reference/forecast/ForecastTotal/#member-endTime) — Last time key in the sum, inclusive.
- [`ForecastTotal.horizon`](/foldy/docs/reference/forecast/ForecastTotal/#member-horizon) — Number of consecutive predicted observations in this sum.
- [`ForecastTotal.prediction`](/foldy/docs/reference/forecast/ForecastTotal/#member-prediction) — Sum of the point forecasts across the entire requested horizon.
- [`ForecastTotal.stdError`](/foldy/docs/reference/forecast/ForecastTotal/#member-stdError) — Scale of the error of the sum. A shock can affect several steps, so adding their individual variances can be wrong. Missing scale gives `null`.
- [`ForecastTotal.confidence`](/foldy/docs/reference/forecast/ForecastTotal/#member-confidence) — Requested nominal coverage for this interval. Measure actual coverage on held-out observations.
- [`ForecastTotal.lower`](/foldy/docs/reference/forecast/ForecastTotal/#member-lower) — Prediction minus the normal critical value times `stdError`. Can be negative even for counts. Absent scale gives `null`.
- [`ForecastTotal.upper`](/foldy/docs/reference/forecast/ForecastTotal/#member-upper) — Prediction plus the same margin. Both bounds equal the prediction for a zero standard error.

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
import { Forecast, type ForecastTotal } from "@foldy/forecast"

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
  const model = yield* data.pipe(Forecast.fit(Demand))
  const Json = Schema.fromJsonString(Demand.Fitted)
  const encoded = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(encoded)
  const total: ForecastTotal = yield* Demand.total({ horizon: 2 }).pipe(
    Effect.provideService(Demand.Current, restored),
  )
  return [restored.parameters.method, total.startTime, total.endTime, total.prediction]
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
["naive",7,8,12]
```

## Behavior

Yield `model.predict({ horizon })` for a local frame, then read it with `Frame.collect` and `Frame.local`. Yield `model.total({ horizon })` for a single sum with its own interval. The static methods on the class also require the class’s `Current` service.

Intervals assume independent normal innovations with constant variance. If the residual scale cannot be estimated, `stdError`, `lower` and `upper` are null. A zero scale gives coincident limits. Predictions are never rounded or clipped.

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

[`FittedForecast`](/foldy/docs/reference/forecast/FittedForecast.md) · [`Prediction`](/foldy/docs/reference/forecast/Prediction.md) · [`PredictOptions`](/foldy/docs/reference/forecast/PredictOptions.md) · [`CheckedTotal`](/foldy/docs/reference/forecast/CheckedTotal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/predict.ts#L24)
