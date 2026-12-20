# Forecast.MovingAverage

`@foldy/forecast` · function

A moving average model. Each fit averages the latest `window` observations and uses that fixed value at every future step. At least one full window is required.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
class Demand extends Forecast.MovingAverage("app/Demand", options) {}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.MovingAverage("lab/Demand", {
  ...daily, version: 1, window: 3,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Demand.fit(data)
  const future = yield* model.predict({ horizon: 2 })
  const rows = yield* Frame.collect(future)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
[5,5]
```

## Behavior

`window` is an integer from 1 to 4,294,967,295. At 1 the point equals the latest observation and there is no within-window spread estimate. Future predictions never feed back into the window. The MA term of ARIMA works with innovations instead.

## Training data and errors

`requires` names decoded columns. Select finite numeric `time` and `value` via field optics or expressions. Training sorts by time and requires unique keys spaced by `step` (positive and finite, default 1). Missing cells, duplicates or gaps give `InvalidObservation`.

Fitting uses the frame executor for the projection and keeps the selected history in memory. `maxRows` has no default cap. Exceeding it gives `Frame.OutputLimitExceeded`. An empty or short history gives `InsufficientData`. Errors and requirements of the source are preserved.

Use a nonblank id and a positive safe integer `version`. Invalid identity throws `StatsError` at declaration. Invalid model settings can throw when first reading `Fitted` or fail in the Effect returned by `fit` and `backtest`.

## Reading the forecast

Yield `model.predict({ horizon })` for a local frame, then read it with `Frame.collect` and `Frame.local`. Yield `model.total({ horizon })` for a single sum with its own interval. The static methods on the class also require the class’s `Current` service.

Intervals assume independent normal innovations with constant variance. If the residual scale cannot be estimated, `stdError`, `lower` and `upper` are null. A zero scale gives coincident limits. Predictions are never rounded or clipped.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas>(id: I, options: Omit<SeriesOptions<C>, "time" | "value"> & { readonly time: Measurement<C>; readonly value: Measurement<C>; } & { readonly window: number; } & { readonly version: V; }): ForecastModel<I, V, RequiredColumns<C>, "movingAverage">
```

### Supporting types

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## See also

- [How many copies of Relay?](/foldy/docs/forecast.md)

- [Replay seven Sunday orders](/foldy/docs/examples/forecast/backtest.md)

[`Forecast.Mean`](/foldy/docs/reference/forecast/Forecast.Mean.md) · [`Forecast.Ses`](/foldy/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.Arima`](/foldy/docs/reference/forecast/Forecast.Arima.md) · [`BacktestOptions`](/foldy/docs/reference/forecast/BacktestOptions.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`ForecastModel`](/foldy/docs/reference/forecast/ForecastModel.md) · [`PredictOptions`](/foldy/docs/reference/forecast/PredictOptions.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`SeriesOptions`](/foldy/docs/reference/forecast/SeriesOptions.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L39)
