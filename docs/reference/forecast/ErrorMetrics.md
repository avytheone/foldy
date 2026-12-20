# ErrorMetrics

`@foldy/forecast` · type

`mae` averages error magnitudes, `rmse` gives larger errors more weight and `bias` averages actual minus forecast. Positive bias signals underprediction. All three are in the scored quantity’s units.

```ts
import type { ErrorMetrics } from "@foldy/forecast"
```

## TypeScript

```ts
interface ErrorMetrics {
    readonly n: number;
    readonly mae: number;
    readonly rmse: number;
    readonly bias: number;
    readonly intervals: number;
    readonly coverage: number | null;
}
```

- [`ErrorMetrics.n`](/foldy/docs/reference/forecast/ErrorMetrics/#member-n) — Number of errors in this score. With overlapping evaluation horizons (`stride < horizon`), a single time key can contribute more than once to the pooled score.
- [`ErrorMetrics.mae`](/foldy/docs/reference/forecast/ErrorMetrics/#member-mae) — Mean of the absolute errors, in the same units as the target.
- [`ErrorMetrics.rmse`](/foldy/docs/reference/forecast/ErrorMetrics/#member-rmse) — Square root of the mean squared error. Large misses matter more here than in MAE.
- [`ErrorMetrics.bias`](/foldy/docs/reference/forecast/ErrorMetrics/#member-bias) — Mean signed error. A positive value indicates underprediction on average. Opposite errors can cancel.
- [`ErrorMetrics.intervals`](/foldy/docs/reference/forecast/ErrorMetrics/#member-intervals) — Rows with both bounds available. Use this as the denominator for coverage.
- [`ErrorMetrics.coverage`](/foldy/docs/reference/forecast/ErrorMetrics/#member-coverage) — Share of available closed intervals containing the actual value. `null` when `intervals` is zero.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type Accuracy, type ErrorMetrics } from "@foldy/forecast"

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
  const report = yield* Demand.backtest(data, { initial: 3, horizon: 2 })
  const daily: Accuracy = report.metrics
  const total: ErrorMetrics = report.totalMetrics
  return { daily: daily.mae, scaled: daily.mase?.toFixed(2), total: total.mae }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
{"daily":1.25,"scaled":"0.80","total":1.5}
```

## Behavior

`n` counts all scores. `intervals` counts rows with both bounds. `coverage` is the share of those rows containing the actual observation, endpoints included, or null without intervals.

## See also

- [Evaluate a forecast against a baseline](/foldy/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`Accuracy`](/foldy/docs/reference/forecast/Accuracy.md) · [`CheckedTotal`](/foldy/docs/reference/forecast/CheckedTotal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L27)
