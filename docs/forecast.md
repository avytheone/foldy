# How many copies of Relay?

A **time series** is the same measurement taken at regular intervals. For a first forecast, repeat the latest value. If Mondays look like other Mondays, try repeating last week instead. This simple **seasonal forecast** gives more elaborate models a result to beat.

**Time series and seasonal naive forecasts**. A support desk received 90 tickets last Monday and 12 on Sunday. How many might come in this Monday?

- Repeat yesterday → 12 tickets. The simplest forecast carries the latest observation forward. It ignores the day of the week.
- Repeat last week → 90 tickets. With a weekly rhythm, last Monday may be a better guide. Check both rules on several past Mondays.

It’s Sunday evening at Side B. A single copy of Relay is left on the shelf. The supplier delivers on Monday and won’t be back for a week. How many records should the shop order?

## Try the order before seeing the sales

The [first order](/foldy/docs/order.md) filled the shelf to six. Now the shop has twelve weeks of daily sales. Each row in [the fictional log](/foldy/docs/examples/forecast/relay.md) starts on Monday. Relay stayed in stock, so a zero means nobody bought a copy that day.

Go back to the end of week 10. The register reads **2, 4, 3, 4, 7, 8, 5**. Sales for week 11 are hidden. Pick a method, make a prediction for Saturday, then reveal the sales. Move the slider to repeat the exercise. The plot shows only the final two weeks of history. Training uses every day before the selected Monday.

[Open the interactive example](/foldy/docs/forecast/#demo-forecast)

The table below the chart shows errors as actual sales minus forecasts. A positive error means we underestimated demand. Average the seven absolute errors to get **daily MAE**. For the “Last week” method the absolute errors add up to six copies, or about 0.86 copies per day.

Week 11 sold **4, 3, 3, 4, 6, 10, 5** copies. A naive forecast repeats Sunday’s five copies every day. It gets the weekly total of **35** exactly right and misses half the Saturday sales. Repeating the previous Saturday gives eight, only two short.

## Start with a benchmark

A **moving average** calms short spikes by averaging the last few measurements. Choose the size of that window. Each new value pushes the oldest one out. A wide window smooths more noise but reacts more slowly to a lasting change.

**Moving average**. Six requests took 40 ms each. The latest one took 103 ms. How much should this spike change the next estimate?

- 1 reading → 103 ms. Only the newest reading counts. This reacts immediately, even to a one-off spike.
- 3 readings → 61 ms. The window contains 40, 40 and 103 ms. Each contributes equally to the estimate.
- 7 readings → 49 ms. All seven readings count. A single spike barely moves the estimate. A lasting slowdown would take longer to show up.

For `Forecast.MovingAverage`, one complete window is enough. A seven-day window needs seven consecutive daily totals. One call to `predict` returns the same average for every future day. Once another daily total arrives, fit again with the updated history to slide the window forward.

Which rule should you try first? For steady traffic, try the mean over the entire history. If behavior recently changed, shorten the window. If the latest state matters most, carry it forward. For gradual growth, **drift** continues the average increase. If weekdays differ from weekends, first try repeating last week.

A **horizon** counts steps into the future. A **period** counts steps in one seasonal cycle. Here both are seven. To forecast the next fortnight keep the period at seven and change the horizon to fourteen.

| Method | What carries forward | Week 11, Saturday |
| --- | --- | ---: |
| `Forecast.Mean` | Average of all 70 days | 3.16 |
| `Forecast.Naive` | Sunday’s sales | 5 |
| `Forecast.Drift` | Sunday plus six days of average growth | 5.35 |
| `Forecast.MovingAverage` | Average of the last seven days | 4.71 |
| `Forecast.SeasonalNaive` | Sales on the previous Saturday | 8 |

Drift uses the first and last observations. The daily change here is `(5 - 1) / 69`. The two seven-day methods both predict **33** for the week. Only one puts more records on Saturday. For the weekly delivery the sum matters. For staffing on Saturday the distribution across days matters too.

## Make the first forecast

Install Forecast with its peers in your ESM project. Forecast uses Stats for the underlying calculations.

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/stats@0.1.0 @foldy/forecast@0.1.0
```

After [setting up Foldy](/foldy/docs/start.md), run this example with just week 10. A single cycle suffices to repeat last week. The class only needs the time key and sales count during training. At prediction time it generates the future keys itself.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const copies = [2, 4, 3, 4, 7, 8, 5]
const week10 = Frame.fromRows(copies.map((copies, i) => ({ day: 64 + i, copies })))

class LastWeek extends Forecast.SeasonalNaive("lesson/LastWeek", {
  version: 1,
  requires: { day: Schema.Number, copies: Schema.Number },
  time: $ => $.day,
  value: $ => $.copies,
  period: 7,
}) {}

const program = Effect.gen(function*() {
  const model = yield* LastWeek.fit(week10)
  const days = yield* model.predict({ horizon: 7 })
  return { days: yield* Frame.collect(days), week: yield* model.total({ horizon: 7 }) }
})
console.log(await Effect.runPromise(program.pipe(Effect.provide(Frame.local))))
```

The result starts with day **71** and ends with day **77**. The forecast for each day matches the corresponding entry in `copies`. The interval bounds are `null` because one cycle gives no pairs a week apart for estimating the errors.

Now run the [complete example](/foldy/docs/examples/forecast/relay.md) using all 84 days. Week 13 is still in the future. The benchmark predicts 38 copies, with nine on Saturday.

```sh
bun packages/forecast/examples/relay.ts
```

## Stop at the end of week 10

The register already contains week 11. To reproduce the Sunday decision, cut the history off at day 70. Keep days with zero sales so that Saturday stays Saturday. The [same two fields](/foldy/docs/optics.md) can select the rows, describe daily sales and train the model.

```ts
import { Forecast } from "@foldy/forecast"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"
import { Effect, Schema } from "effect"

const Sale = Schema.Struct({ day: Schema.Int, copies: Schema.Int }).pipe(Selection.withOptics)
const day = Sale.optic("day")
const copies = Sale.optic($ => $.copies)
const daily = Forecast.series({ requires: Sale.fields, time: day, value: copies })
const throughSunday = Selection.where(day.when(t => t.lte(70))).select(day, copies)
class Weekly extends Forecast.SeasonalNaive("lesson/Weekly", { ...daily, version: 1, period: 7 }) {}

const sales = [2, 4, 3, 4, 7, 8, 5, 4, 3, 3, 4, 6, 10, 5]
const history = Frame.fromRows(sales.map((copies, i) => ({ day: i + 64, copies })))
const sample = history.pipe(Frame.select(throughSunday))
const program = Effect.gen(function*() {
  const summary = yield* sample.pipe(Stats.describe(daily.value))
  const model = yield* sample.pipe(Forecast.fit(Weekly))
  const week = yield* model.total({ horizon: 7 })
  return { days: summary.n, expected: week.prediction }
})
console.log(await Effect.runPromise(program.pipe(Effect.provide(Frame.local))))
```

Only the **seven days** of week 10 enter the calculation. The forecast for week 11 is **33 copies**. The store actually sold 35. [Run the same selection on all 12 weeks](/foldy/docs/examples/forecast/week-11.md) to train on 70 days and share one snapshot between the summary and forecast.

## Keep the calendar intact

- `time` and `value` select numeric expressions. Foldy sorts the rows and checks that every key is unique and evenly spaced. With consecutive day numbers, `step` defaults to 1. Use 7 for observations seven days apart, or encode calendar months as consecutive month numbers.
- Decide what happened on missing days. A broken register is different from a genuine zero. If stock ran out, sales can understate demand. Silently skipping a row shifts every subsequent weekday. Duplicates, gaps and missing values fail the fit.
- Train one regular series at a time. Filter to the album and aggregate receipts by day before training. Set `maxRows` to bound the projected history held in memory.

If you expect 30 visitors tomorrow, you could [use regression](/foldy/docs/regression.md). For Relay we only have sales history. Weekly totals have been rising. [Can we keep the Saturday peak and follow the growth?](/foldy/docs/smoothing.md)

[Benchmark methods and prediction intervals in Forecasting: Principles and Practice](https://otexts.com/fpp3/toolbox.html) · [Forecast API](/foldy/docs/forecast-api.md)

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Forecast.SeasonalNaive`](/foldy/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md) · [`expr.lte`](/foldy/docs/reference/frame/expr.lte.md) · [`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md)
