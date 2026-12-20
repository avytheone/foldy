# Forecast.Arima

`@foldy/forecast` · function

Fit a nonseasonal autoregressive integrated moving-average model. After d differences, use p past observations and q past innovations. The example models a change with a constant.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
class Demand extends Forecast.Arima("app/Demand", options) {}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ArimaOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { order: [0, 1, 0], constant: true } satisfies ArimaOptions
class Demand extends Forecast.Arima("lab/Demand", {
  ...daily, version: 1, ...tuning,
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
[6.8,7.6]
```

## Behavior

In `order: [p, d, q]` use nonnegative integers with `p + q <= 12` and `d` in {0, 1, 2}. A constant on the differenced scale defaults to true for d = 0 and false otherwise. It is forbidden with d = 2.

Train on at least `d + 2*p + q + Number(constant) + 1` rows. The model conditions on initial observations, then estimates by conditional least squares. The MA terms are added. Order selection is manual and the search can find a local optimum.

Prediction intervals propagate innovations through the recursion while holding fitted parameters fixed. Compare candidate orders on later observations. Convergence or numerical problems can produce `StatsError`.

## Training data and errors

`requires` names decoded columns. Select finite numeric `time` and `value` via field optics or expressions. Training sorts by time and requires unique keys spaced by `step` (positive and finite, default 1). Missing cells, duplicates or gaps give `InvalidObservation`.

Fitting uses the frame executor for the projection and keeps the selected history in memory. `maxRows` has no default cap. Exceeding it gives `Frame.OutputLimitExceeded`. An empty or short history gives `InsufficientData`. Errors and requirements of the source are preserved.

Use a nonblank id and a positive safe integer `version`. Invalid identity throws `StatsError` at declaration. Invalid model settings can throw when first reading `Fitted` or fail in the Effect returned by `fit` and `backtest`.

## Reading the forecast

Yield `model.predict({ horizon })` for a local frame, then read it with `Frame.collect` and `Frame.local`. Yield `model.total({ horizon })` for a single sum with its own interval. The static methods on the class also require the class’s `Current` service.

Intervals assume independent normal innovations with constant variance. If the residual scale cannot be estimated, `stdError`, `lower` and `upper` are null. A zero scale gives coincident limits. Predictions are never rounded or clipped.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas>(id: I, options: Omit<SeriesOptions<C>, "time" | "value"> & { readonly time: Measurement<C>; readonly value: Measurement<C>; } & ArimaOptions & { readonly version: V; }): ForecastModel<I, V, RequiredColumns<C>, "arima">
```

### Supporting types

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## See also

- [How autoregression uses the past](/foldy/docs/arima.md)

- [Find a weekly pattern in forecast errors](/foldy/docs/examples/forecast/changes.md)

[`ArimaOptions`](/foldy/docs/reference/forecast/ArimaOptions.md) · [`Forecast.Drift`](/foldy/docs/reference/forecast/Forecast.Drift.md) · [`Forecast.Holt`](/foldy/docs/reference/forecast/Forecast.Holt.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`ForecastModel`](/foldy/docs/reference/forecast/ForecastModel.md) · [`PredictOptions`](/foldy/docs/reference/forecast/PredictOptions.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`SeriesOptions`](/foldy/docs/reference/forecast/SeriesOptions.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L49)
