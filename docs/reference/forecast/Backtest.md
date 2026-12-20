# Backtest

`@foldy/forecast` · type

`folds` counts origins. `metrics` scores all predicted points, `byHorizon` groups by lead and `totalMetrics` scores one sum per origin. Explore the local frames `predictions` and `totals` to find the periods behind the averages.

```ts
import type { Backtest } from "@foldy/forecast"
```

## TypeScript

```ts
interface Backtest {
    readonly folds: number;
    readonly metrics: Accuracy;
    readonly totalMetrics: ErrorMetrics;
    readonly totals: Frame<CheckedTotal>;
    readonly byHorizon: readonly (Accuracy & {
        readonly horizon: number;
    })[];
    readonly predictions: Frame<CheckedPrediction>;
}
```

- [`Backtest.folds`](/foldy/docs/reference/forecast/Backtest/#member-folds) — Number of origins with a full horizon. For n observations this is `floor((n - initial - horizon) / stride) + 1`.
- [`Backtest.metrics`](/foldy/docs/reference/forecast/Backtest/#member-metrics) — Pool every error at every lead. Check `metrics.n` against `folds × horizon`.
- [`Backtest.totalMetrics`](/foldy/docs/reference/forecast/Backtest/#member-totalMetrics) — Score one sum per origin. For weekly orders on daily data, set `horizon: 7` and `stride: 7` and align the first origin with the order schedule.
- [`Backtest.byHorizon`](/foldy/docs/reference/forecast/Backtest/#member-byHorizon) — Array ordered by lead. Its first element scores all one-step forecasts, including those from later origins.
- [`Backtest.predictions`](/foldy/docs/reference/forecast/Backtest/#member-predictions) — Local frame with one `CheckedPrediction` per origin and lead. Use both `origin` and `horizon` as the key.
- [`Backtest.totals`](/foldy/docs/reference/forecast/Backtest/#member-totals) — Local frame with one `CheckedTotal` per origin. Opposite errors within the horizon can cancel in the total.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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

Expected output

```json
{"folds":2,"points":4,"mae":1.25,"totals":2,"byLead":[1.5,1]}
```

## See also

- [Evaluate a forecast against a baseline](/foldy/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`Accuracy`](/foldy/docs/reference/forecast/Accuracy.md) · [`ErrorMetrics`](/foldy/docs/reference/forecast/ErrorMetrics.md) · [`CheckedPrediction`](/foldy/docs/reference/forecast/CheckedPrediction.md) · [`CheckedTotal`](/foldy/docs/reference/forecast/CheckedTotal.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L42)
