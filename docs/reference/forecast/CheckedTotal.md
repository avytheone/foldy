# CheckedTotal

`@foldy/forecast` · type

A historical forecast of the sum, with `origin`, `trainSize`, observed total `actual` and signed error `actual - prediction`. Opposite errors can cancel within a horizon.

```ts
import type { CheckedTotal } from "@foldy/forecast"
```

## TypeScript

```ts
interface CheckedTotal extends ForecastTotal, Checked {
}
```

```ts
startTime: number
endTime: number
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

- [`CheckedTotal.startTime`](/foldy/docs/reference/forecast/CheckedTotal/#member-startTime) — First time key in the sum, one step after the training series.
- [`CheckedTotal.endTime`](/foldy/docs/reference/forecast/CheckedTotal/#member-endTime) — Last time key in the sum, inclusive.
- [`CheckedTotal.horizon`](/foldy/docs/reference/forecast/CheckedTotal/#member-horizon) — Number of consecutive predicted observations in this sum.
- [`CheckedTotal.prediction`](/foldy/docs/reference/forecast/CheckedTotal/#member-prediction) — Sum of the point forecasts across the entire requested horizon.
- [`CheckedTotal.stdError`](/foldy/docs/reference/forecast/CheckedTotal/#member-stdError) — Scale of the error of the sum. A shock can affect several steps, so adding their individual variances can be wrong. Missing scale gives `null`.
- [`CheckedTotal.confidence`](/foldy/docs/reference/forecast/CheckedTotal/#member-confidence) — Requested nominal coverage for this interval. Measure actual coverage on held-out observations.
- [`CheckedTotal.lower`](/foldy/docs/reference/forecast/CheckedTotal/#member-lower) — Prediction minus the normal critical value times `stdError`. Can be negative even for counts. Absent scale gives `null`.
- [`CheckedTotal.upper`](/foldy/docs/reference/forecast/CheckedTotal/#member-upper) — Prediction plus the same margin. Both bounds equal the prediction for a zero standard error.
- [`CheckedTotal.origin`](/foldy/docs/reference/forecast/CheckedTotal/#member-origin) — Last time key included in this training window. All target keys follow it.
- [`CheckedTotal.trainSize`](/foldy/docs/reference/forecast/CheckedTotal/#member-trainSize) — Observations actually passed to this fit. A fixed `window` can make this smaller than `initial`.
- [`CheckedTotal.error`](/foldy/docs/reference/forecast/CheckedTotal/#member-error) — Actual minus prediction. A positive value means the model forecast too little.
- [`CheckedTotal.actual`](/foldy/docs/reference/forecast/CheckedTotal/#member-actual) — Sum of the held-out observations from `startTime` through `endTime`.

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

[`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`ForecastTotal`](/foldy/docs/reference/forecast/ForecastTotal.md) · [`ErrorMetrics`](/foldy/docs/reference/forecast/ErrorMetrics.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L22)
