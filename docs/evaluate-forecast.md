# Evaluate a forecast against a baseline

A workshop alternates between quiet and busy shifts. At the end of every second shift, estimate the workload for the next two. Should we repeat the last observation twice, or repeat the last pair? Save as `compare.ts` after [setup](/foldy/docs/start.md) and run `bun compare.ts`.

## Keep the test periods identical

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const shifts = [2, 8, 3, 9, 4, 10, 5, 11]
const history = Frame.fromRows(shifts.map((jobs, i) => ({ shift: i + 1, jobs })))
const data = Forecast.series({
  requires: { shift: Schema.Number, jobs: Schema.Number },
  time: $ => $.shift,
  value: $ => $.jobs,
})
class Last extends Forecast.Naive("jobs/Last", { ...data, version: 1 }) {}
class Cycle extends Forecast.SeasonalNaive("jobs/Cycle", {
  ...data, version: 1, period: 2,
}) {}

const schedule = { initial: 4, horizon: 2, stride: 2, scalePeriod: 2 }
const run = Effect.forEach([Last, Cycle], model => Effect.gen(function* () {
  const { metrics, totalMetrics } = yield* Forecast.backtest(history, model, schedule)
  return { shift: metrics.mae, pair: totalMetrics.mae, scaled: metrics.mase }
}))
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
[{"shift":3,"pair":4,"scaled":3},{"shift":1,"pair":2,"scaled":1}]
```

The first row is `Last`, the second is `Cycle`. Both methods see shifts 1–4 and predict shifts 5–6. After seeing those outcomes they train again on shifts 1–6 and predict 7–8. The same schedule makes the errors comparable.

| At the end of shift 4 | Forecast | Actual | Absolute errors | Absolute error in the sum |
| --- | --- | --- | --- | --- |
| Last value | 9, 9 | 4, 10 | 5 and 1 | 4 |
| Last pair | 3, 9 | 4, 10 | 1 and 1 | 2 |

The second cutoff produces the same errors. Across all four predictions the mean absolute errors per shift are 3 and 1. For the last-value rule, opposite errors partly cancel in the total. Use `metrics.mae` when scheduling individual shifts and `totalMetrics.mae` when buying supplies for both.

## Interpret the scale

`scalePeriod: 2` measures the typical change between corresponding shifts in the training window. Here every such change is one job. Dividing absolute errors by that value leaves the numbers unchanged. This scaled metric, MASE, is available in `metrics` and `byHorizon`. If the denominator is zero or unavailable, expect `null`. A value of 1 compares the test error to the in-sample scale. It does not imply a tie between the two candidates.

## Check the choice before using it

Keep `Cycle` as the candidate on this tiny example. Collect more shifts and test the frozen rule on later, untouched observations. Avoid deriving features or filling gaps with information from after each cutoff. Foldy needs unique, regularly spaced numeric times. A closed shift and an unrecorded shift have different meanings. [Resolve missing data](/foldy/docs/missing-values.md) before fitting.

## Diagnose a missing day

A missing cell and a missing row are different problems. An absent Tuesday has no cell for `expr.fillNull` to replace. This daily grid jumps straight from day 1 to day 3.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

class Last extends Forecast.Naive("jobs/GridCheck", {
  version: 1,
  requires: { day: Schema.Number, jobs: Schema.Number },
  time: $ => $.day,
  value: $ => $.jobs,
}) {}
const partial = Frame.fromRows([{ day: 1, jobs: 2 }, { day: 3, jobs: 5 }])
const check = Last.fit(partial).pipe(
  Effect.as("ready"),
  Effect.catchTag("StatsError", e => e.reason === "InvalidObservation"
    ? Effect.succeed("check calendar and values")
    : Effect.fail(e)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(check)))
```

```json
"check calendar and values"
```

An invalid observation can also mean a duplicate time or a nonfinite value. Compare the original keys with the expected calendar. Recover the missing record from the source if possible. Insert zero only if you know the workshop had no jobs. Renumbering the remaining days would move Wednesday into Tuesday’s place and change the meaning of every later forecast.

For a changing source, run both analyses against [one snapshot](/foldy/docs/streams-and-snapshots.md). For a longer comparison of nine methods and their prediction intervals, [replay seven orders](/foldy/docs/backtesting.md).

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.Naive`](/foldy/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.SeasonalNaive`](/foldy/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
