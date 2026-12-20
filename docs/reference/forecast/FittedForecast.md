# FittedForecast

`@foldy/forecast` · type

A fitted value with `n`, `lastTime`, `step`, `residualStdError` and method-specific parameters. Its prediction and total Effects need no training data or executor. Invalid horizons or confidence levels yield `StatsError`.

```ts
import type { FittedForecast } from "@foldy/forecast"
```

## TypeScript

```ts
interface FittedForecast<I extends string, V extends number, K extends Method> extends Trained {
    readonly [owner]: Identity<I, V>;
    readonly parameters: Extract<Parameters, {
        readonly method: K;
    }>;
    readonly predict: (options: PredictOptions) => Effect.Effect<Frame<Prediction>, StatsError>;
    readonly total: (options: PredictOptions) => Effect.Effect<ForecastTotal, StatsError>;
}
```

```ts
n: number
lastTime: number
step: number
residualStdError: number | null
```

- [`FittedForecast.n`](/foldy/docs/reference/forecast/FittedForecast/#member-n) — Length of the history passed to this fit. `Forecast.MovingAverage` uses only the last `parameters.window` rows to estimate its level and scale.
- [`FittedForecast.lastTime`](/foldy/docs/reference/forecast/FittedForecast/#member-lastTime) — Time key of the final training row. The first forecast is one step later.
- [`FittedForecast.step`](/foldy/docs/reference/forecast/FittedForecast/#member-step) — Spacing of consecutive numeric time keys. Use the same units to label predictions.
- [`FittedForecast.parameters`](/foldy/docs/reference/forecast/FittedForecast/#member-parameters) — Method-specific state needed to continue the series. Narrow on `parameters.method` before reading a level, a cycle or ARIMA history.
- [`FittedForecast.residualStdError`](/foldy/docs/reference/forecast/FittedForecast/#member-residualStdError) — Estimated scale of the training errors. With no residual degrees of freedom it is `null`. A point forecast is still possible.
- [`FittedForecast.predict`](/foldy/docs/reference/forecast/FittedForecast/#member-predict) — Forecast from this fit without rereading the series. Supply a positive integer `horizon`. Collect the local result frame separately. Prediction bounds can be `null` when uncertainty cannot be estimated.
- [`FittedForecast.total`](/foldy/docs/reference/forecast/FittedForecast/#member-total) — Estimate a single horizon total from this fit. Its uncertainty accounts for dependence between steps. Use the total’s own limits. Adding the stepwise limits ignores shared errors.

### Supporting types

```ts
interface Trained extends Estimate {
    readonly n: number;
    readonly lastTime: number;
    readonly step: number;
}
```

```ts
interface Estimate {
    readonly parameters: Parameters;
    readonly residualStdError: number | null;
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

Yield `model.predict({ horizon })` for a local frame, then read it with `Frame.collect` and `Frame.local`. Yield `model.total({ horizon })` for a single sum with its own interval. The static methods on the class also require the class’s `Current` service.

Intervals assume independent normal innovations with constant variance. If the residual scale cannot be estimated, `stdError`, `lower` and `upper` are null. A zero scale gives coincident limits. Predictions are never rounded or clipped.

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

[`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`ForecastModel`](/foldy/docs/reference/forecast/ForecastModel.md) · [`Parameters`](/foldy/docs/reference/forecast/Parameters.md) · [`Prediction`](/foldy/docs/reference/forecast/Prediction.md) · [`ForecastTotal`](/foldy/docs/reference/forecast/ForecastTotal.md) · [`PredictOptions`](/foldy/docs/reference/forecast/PredictOptions.md) · [`Method`](/foldy/docs/reference/forecast/Method.md) · [`Identity`](/foldy/docs/reference/stats/adapter/Identity.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/models.ts#L14)
