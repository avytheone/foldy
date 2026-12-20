# Forecast

`@foldy/forecast` · namespace

Declare, fit and evaluate forecasts for one regular numeric series. Start with a last-value benchmark. Compare more elaborate methods on the same future periods.

```ts
import { Forecast } from "@foldy/forecast"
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
class Demand extends Forecast.Mean("lab/Demand", {
  ...daily, version: 1,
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
[4,4]
```

## Behavior

`requires` names decoded columns. Select finite numeric `time` and `value` via field optics or expressions. Training sorts by time and requires unique keys spaced by `step` (positive and finite, default 1). Missing cells, duplicates or gaps give `InvalidObservation`.

Fitting uses the frame executor for the projection and keeps the selected history in memory. `maxRows` has no default cap. Exceeding it gives `Frame.OutputLimitExceeded`. An empty or short history gives `InsufficientData`. Errors and requirements of the source are preserved.

Yield `model.predict({ horizon })` for a local frame, then read it with `Frame.collect` and `Frame.local`. Yield `model.total({ horizon })` for a single sum with its own interval. The static methods on the class also require the class’s `Current` service.

## TypeScript

[`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.Mean`](/foldy/docs/reference/forecast/Forecast.Mean.md) · [`Forecast.Naive`](/foldy/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.Drift`](/foldy/docs/reference/forecast/Forecast.Drift.md) · [`Forecast.MovingAverage`](/foldy/docs/reference/forecast/Forecast.MovingAverage.md) · [`Forecast.SeasonalNaive`](/foldy/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.Ses`](/foldy/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.Holt`](/foldy/docs/reference/forecast/Forecast.Holt.md) · [`Forecast.HoltWinters`](/foldy/docs/reference/forecast/Forecast.HoltWinters.md) · [`Forecast.Arima`](/foldy/docs/reference/forecast/Forecast.Arima.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md)

## See also

- [Forecast API](/foldy/docs/forecast-api.md)

[`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.Naive`](/foldy/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L29)
