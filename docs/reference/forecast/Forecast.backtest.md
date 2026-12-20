# Forecast.backtest

`@foldy/forecast` · function

Replay a forecast from successive cutoffs. Read the history once, refit independently at each origin and compare against observations kept out of that fit. Only complete future horizons count.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
Forecast.backtest(data, Demand, options)
data.pipe(Forecast.backtest(Demand, options))
Demand.backtest(data, options)
```

Result `Analysis<Backtest, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type BacktestOptions, type Backtest } from "@foldy/forecast"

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
  const options: BacktestOptions = { initial: 3, horizon: 2 }
  const report: Backtest = yield* data.pipe(
    Forecast.backtest(Demand, options),
  )
  return {
    folds: report.folds, points: report.metrics.n,
    mae: report.metrics.mae, totals: report.totalMetrics.n,
    byLead: report.byHorizon.map(row => row.mae),
  }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

### Direct call

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type BacktestOptions, type Backtest } from "@foldy/forecast"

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
  const options: BacktestOptions = { initial: 3, horizon: 2 }
  const report: Backtest = yield* Forecast.backtest(data, Demand, options)
  return {
    folds: report.folds, points: report.metrics.n,
    mae: report.metrics.mae, totals: report.totalMetrics.n,
    byLead: report.byHorizon.map(row => row.mae),
  }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

### Expected output of either program

```json
{"folds":2,"points":4,"mae":1.25,"totals":2,"byLead":[1.5,1]}
```

## What enters each fit

Issue the first forecast after `initial` rows. The last of these rows supplies `origin`. Score the next `horizon` observations. Advance by `stride` (default 1). History expands by default. To forget older data, limit training to the last `window` rows. The window must fit inside the initial history and meet the model minimum.

For n rows the number of folds is `1 + floor((n - initial - horizon) / stride)`. Fewer than `initial + horizon` rows give `InsufficientData`. Overlapping horizons count the same time at different leads. Use `byHorizon` to separate those tasks.

## What gets scored

Positive error means underprediction. `metrics` evaluates the points, `totalMetrics` the sum at each origin. A large miss today can cancel tomorrow’s miss in the opposite direction. Read both when timing and inventory volume matter.

`scalePeriod` defaults to 1. `mase` belongs to `metrics` and `byHorizon` only. Its denominator is estimated from each training slice. See `Accuracy` for missing scales.

## Execution and bounds

`requires` names decoded columns. Select finite numeric `time` and `value` via field optics or expressions. Training sorts by time and requires unique keys spaced by `step` (positive and finite, default 1). Missing cells, duplicates or gaps give `InvalidObservation`.

Fitting uses the frame executor for the projection and keeps the selected history in memory. `maxRows` has no default cap. Exceeding it gives `Frame.OutputLimitExceeded`. An empty or short history gives `InsufficientData`. Errors and requirements of the source are preserved.

No active fit is required. The report retains `folds * horizon` predictions and one total per fold. Set `maxPredictions` to bound this cost. Exceeding it gives `InvalidArgument` before fitting folds. Read report frames with `Frame.local`.

## TypeScript

Overload 1

```ts
<A extends object>(model: Testable<A>, options: BacktestOptions): <E, R>(frame: Frame<A, E, R>) => Analysis<Backtest, E, R>
```

Overload 2

```ts
<A extends object, E, R>(frame: Frame<A, E, R>, model: Testable<A>, options: BacktestOptions): Analysis<Backtest, E, R>
```

### Supporting types

```ts
interface Testable<A extends object> {
    readonly backtest: <E, R>(frame: Frame<A, E, R>, options: BacktestOptions) => Analysis<Backtest, E, R>;
}
```

## See also

- [Evaluate a forecast against a baseline](/foldy/docs/evaluate-forecast.md)

- [Replay seven Sunday orders](/foldy/docs/examples/forecast/backtest.md)

[`BacktestOptions`](/foldy/docs/reference/forecast/BacktestOptions.md) · [`Backtest`](/foldy/docs/reference/forecast/Backtest.md) · [`CheckedPrediction`](/foldy/docs/reference/forecast/CheckedPrediction.md) · [`CheckedTotal`](/foldy/docs/reference/forecast/CheckedTotal.md) · [`Accuracy`](/foldy/docs/reference/forecast/Accuracy.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Forecast.MovingAverage`](/foldy/docs/reference/forecast/Forecast.MovingAverage.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L62)
