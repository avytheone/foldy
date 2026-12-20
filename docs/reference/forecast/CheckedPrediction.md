# CheckedPrediction

`@foldy/forecast` · type

One lead from a historical `origin`, the last training time. `trainSize` counts the rows used there. `error` is actual minus prediction. Divide its magnitude by the fold’s training scale to obtain `scaledAbsoluteError` or null when the scale is unavailable.

```ts
import type { CheckedPrediction } from "@foldy/forecast"
```

## TypeScript

```ts
interface CheckedPrediction extends Prediction, Checked {
    readonly scaledAbsoluteError: number | null;
}
```

```ts
time: number
horizon: number
prediction: number
confidence: number
stdError: number | null
lower: number | null
upper: number | null
origin: number
trainSize: number
actual: number
error: number
```

- [`CheckedPrediction.time`](/foldy/docs/reference/forecast/CheckedPrediction/#member-time) — Numeric key of the predicted observation. In a backtest this is the original held-out key.
- [`CheckedPrediction.horizon`](/foldy/docs/reference/forecast/CheckedPrediction/#member-horizon) — One-based lead. A value of 2 means the second observation after the forecast origin.
- [`CheckedPrediction.prediction`](/foldy/docs/reference/forecast/CheckedPrediction/#member-prediction) — Point forecast for this single step in the original value units.
- [`CheckedPrediction.stdError`](/foldy/docs/reference/forecast/CheckedPrediction/#member-stdError) — Modeled error scale at this lead, or `null` without a residual scale. Its growth with the horizon depends on the method.
- [`CheckedPrediction.confidence`](/foldy/docs/reference/forecast/CheckedPrediction/#member-confidence) — Requested nominal coverage for this interval. Measure actual coverage on held-out observations.
- [`CheckedPrediction.lower`](/foldy/docs/reference/forecast/CheckedPrediction/#member-lower) — Prediction minus the normal critical value times `stdError`. Can be negative even for counts. Absent scale gives `null`.
- [`CheckedPrediction.upper`](/foldy/docs/reference/forecast/CheckedPrediction/#member-upper) — Prediction plus the same margin. Both bounds equal the prediction for a zero standard error.
- [`CheckedPrediction.origin`](/foldy/docs/reference/forecast/CheckedPrediction/#member-origin) — Last time key included in this training window. All target keys follow it.
- [`CheckedPrediction.trainSize`](/foldy/docs/reference/forecast/CheckedPrediction/#member-trainSize) — Observations actually passed to this fit. A fixed `window` can make this smaller than `initial`.
- [`CheckedPrediction.error`](/foldy/docs/reference/forecast/CheckedPrediction/#member-error) — Actual minus prediction. A positive value means the model forecast too little.
- [`CheckedPrediction.actual`](/foldy/docs/reference/forecast/CheckedPrediction/#member-actual) — Observed value held out for this time key.
- [`CheckedPrediction.scaledAbsoluteError`](/foldy/docs/reference/forecast/CheckedPrediction/#member-scaledAbsoluteError) — Absolute error divided by the mean absolute difference at lag `scalePeriod` over the full training window for this origin. No pairs or a zero denominator gives `null`.

### Supporting types

```ts
interface Checked {
    readonly origin: number;
    readonly trainSize: number;
    readonly actual: number;
    readonly error: number;
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type CheckedPrediction, type CheckedTotal } from "@foldy/forecast"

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
  const points: readonly CheckedPrediction[] = yield* Frame.collect(report.predictions)
  const totals: readonly CheckedTotal[] = yield* Frame.collect(report.totals)
  return {
    points: points.map(row => [row.origin, row.horizon, row.error]),
    totals: totals.map(row => [row.origin, row.error]),
  }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
{"points":[[3,1,2],[3,2,1],[4,1,-1],[4,2,1]],"totals":[[3,3],[4,0]]}
```

## See also

- [Evaluate a forecast against a baseline](/foldy/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`Prediction`](/foldy/docs/reference/forecast/Prediction.md) · [`Accuracy`](/foldy/docs/reference/forecast/Accuracy.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L23)
