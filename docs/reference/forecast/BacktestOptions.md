# BacktestOptions

`@foldy/forecast` · type

Choose the first training cutoff and the forecast horizon. At each cutoff, fit on the available history and compare the predictions to the next `horizon` observations. All counts are integers.

```ts
import type { BacktestOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface BacktestOptions extends PredictOptions {
    readonly initial: number;
    readonly stride?: number;
    readonly window?: number;
    readonly scalePeriod?: number;
    readonly maxPredictions?: number;
}
```

```ts
horizon: number
confidence?: number
```

- [`BacktestOptions.initial`](/foldy/docs/reference/forecast/BacktestOptions/#member-initial) — Rows before the first held-out observation, from the model minimum through 4,294,967,295. With `initial: 4`, training ends at row 4 and evaluation starts at row 5. Leave a full horizon for testing.
- [`BacktestOptions.stride`](/foldy/docs/reference/forecast/BacktestOptions/#member-stride) — Move the origin by 1 to 4,294,967,295 observations. Smaller than `horizon` means overlapping test periods. Default `1`.
- [`BacktestOptions.window`](/foldy/docs/reference/forecast/BacktestOptions/#member-window) — Omit for growing history. Otherwise pass only the last few training rows, at least the model minimum and at most `initial`. The separate `window` in `Forecast.MovingAverage` sets how many values the model averages.
- [`BacktestOptions.scalePeriod`](/foldy/docs/reference/forecast/BacktestOptions/#member-scalePeriod) — Lag for the MASE denominator, from 1 to 4,294,967,295. If a training window has no pair that far apart or all paired differences are zero, the combined MASE is `null`. Default `1`.
- [`BacktestOptions.maxPredictions`](/foldy/docs/reference/forecast/BacktestOptions/#member-maxPredictions) — Cap on `folds * horizon`, from 1 to 4,294,967,295. Exceeding it gives `InvalidArgument`. Default `4294967295`.
- [`BacktestOptions.horizon`](/foldy/docs/reference/forecast/BacktestOptions/#member-horizon) — Number of future observations, an integer from 1 to 4,294,967,295. On a weekly grid 7 means seven weeks.
- [`BacktestOptions.confidence`](/foldy/docs/reference/forecast/BacktestOptions/#member-confidence) — Central prediction interval level, strictly between 0 and 1. Default `0.95`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type BacktestOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.MovingAverage("lab/Demand", {
  ...daily, version: 1, window: 2,
}) {}

const read = Effect.gen(function* () {
  const evaluate = (options: BacktestOptions) => Effect.gen(function* () {
    const report = yield* Demand.backtest(data, options)
    const rows = yield* Frame.collect(report.predictions)
    return {
      sizes: rows.map(row => row.trainSize),
      mae: report.metrics.mae,
      mase: report.metrics.mase,
    }
  })
  const schedule = { initial: 4, horizon: 1 }
  return {
    growing: yield* evaluate(schedule),
    fixed: yield* evaluate({ ...schedule, window: 2 }),
  }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Expected output

```json
{"growing":{"sizes":[4,5],"mae":0.75,"mase":0.5},"fixed":{"sizes":[2,2],"mae":0.75,"mase":0.75}}
```

## Behavior

The example uses a two-row moving average in both runs. First give the model four rows, then five. Repeat with a fixed two-row training history. Both fits see the same last two values and give the same MAE. MASE changes because its denominator uses the entire history supplied to each fit.

For 12 rows, `initial: 6`, `horizon: 3` and `stride: 2`, the training sets end on rows 6 and 8. Row 10 leaves only two future observations. Allow at least 6 forecast points in `maxPredictions`. The input limit `maxRows` is independent.

## See also

- [Evaluate a forecast against a baseline](/foldy/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`PredictOptions`](/foldy/docs/reference/forecast/PredictOptions.md) · [`Accuracy`](/foldy/docs/reference/forecast/Accuracy.md) · [`Forecast.MovingAverage`](/foldy/docs/reference/forecast/Forecast.MovingAverage.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L40)
