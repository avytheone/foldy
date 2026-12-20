# Accuracy

`@foldy/forecast` · type

Point metrics also include MASE. Each absolute error is divided by the mean absolute change at `scalePeriod` on that fold’s training data. The resulting ratios are then averaged.

```ts
import type { Accuracy } from "@foldy/forecast"
```

## TypeScript

```ts
interface Accuracy extends ErrorMetrics {
    readonly mase: number | null;
}
```

```ts
n: number
mae: number
rmse: number
bias: number
intervals: number
coverage: number | null
```

- [`Accuracy.n`](/foldy/docs/reference/forecast/Accuracy/#member-n) — Number of errors in this score. With overlapping evaluation horizons (`stride < horizon`), a single time key can contribute more than once to the pooled score.
- [`Accuracy.mae`](/foldy/docs/reference/forecast/Accuracy/#member-mae) — Mean of the absolute errors, in the same units as the target.
- [`Accuracy.rmse`](/foldy/docs/reference/forecast/Accuracy/#member-rmse) — Square root of the mean squared error. Large misses matter more here than in MAE.
- [`Accuracy.bias`](/foldy/docs/reference/forecast/Accuracy/#member-bias) — Mean signed error. A positive value indicates underprediction on average. Opposite errors can cancel.
- [`Accuracy.intervals`](/foldy/docs/reference/forecast/Accuracy/#member-intervals) — Rows with both bounds available. Use this as the denominator for coverage.
- [`Accuracy.coverage`](/foldy/docs/reference/forecast/Accuracy/#member-coverage) — Share of available closed intervals containing the actual value. `null` when `intervals` is zero.
- [`Accuracy.mase`](/foldy/docs/reference/forecast/Accuracy/#member-mase) — Mean of the individually scaled absolute errors. One unavailable scale makes MASE `null` for the entire score. Below 1 means smaller errors on average than the training benchmark on this scale.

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

If even one contributing scale is missing or zero, `mase` is null. A value below 1 means smaller errors on average relative to the in-sample scale. Compare actual held-out benchmarks separately.

## See also

- [Evaluate a forecast against a baseline](/foldy/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`ErrorMetrics`](/foldy/docs/reference/forecast/ErrorMetrics.md) · [`CheckedPrediction`](/foldy/docs/reference/forecast/CheckedPrediction.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L37)
