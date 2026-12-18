# How autoregression uses the past

Jobs are piling up in a queue. How many will be waiting in a minute? **Autoregression** uses past values of the quantity you want to predict. If a queue usually drains slowly, its length right now tells you something about the next minute.

**Autoregression**. A queue usually holds 20 jobs. Suppose half the gap from 20 persists each minute. Set the current queue size.

- 36 now → 28 in a minute. There are 16 extra jobs. We expect 8 extra next minute, then 4. Each forecast feeds the following step.
- 20 now → 20 in a minute. The current value is right at the usual level. The rule has no reason to move the forecast.
- 4 now → 12 in a minute. Now the queue is 16 below normal. We expect the gap to shrink to 8, then 4. The same rule works in both directions.

How does the model know how quickly the queue drains? During training it looks at pairs of consecutive readings and learns how much weight to give the previous one. If a spike of 16 jobs typically leaves 8 extra jobs a minute later, that weight will be near one half. Take measurements of **one queue at regular intervals**, say once a minute. Start with a lookback of one step. After training, the latest reading is then enough to make a prediction.

What if there is no pattern after a spike? An [average of recent readings](/foldy/docs/forecast/#start-with-a-benchmark) may do better. If spikes recur every Monday, try [repeating last week](/foldy/docs/forecast.md). A [backtest](/foldy/docs/backtesting.md) will show how the rules compare over the time you care about.

## Read the three numbers

Side B sold ten copies of Relay on Saturday and five on Sunday. Which clue is most useful for Monday? The five copies sold? The drop of five? Or how far Sunday fell short of what we expected?

**ARIMA** can combine three clues. It can use recent values, work with the changes between them, and correct for recent surprises. A one-step forecast error is called an **innovation**. If we expected seven sales on Sunday and saw five, the error is −2.

**ARIMA and forecast errors (MA)**. We saw 140 requests. Our rule adds half the latest surprise to a baseline of 100 next time. What had we predicted?

- Expected 100 → Next forecast 120. There were 40 unexpected requests. Half the surprise adds 20 to the baseline.
- Expected 140 → Next forecast 100. The count was just as high, but fully expected. The error is zero, so there is no correction this time.

In Foldy, `order: [p, d, q]` chooses the clues. For autoregression using just the previous value, set `[1, 0, 0]`. With `d = 0` Foldy includes a constant by default (`constant: true`). For the shop, try all three clues together.

| Term | What to choose | Example for `[1, 1, 1]` |
| --- | --- | --- |
| AR, autoregression | `p` previous values | Use yesterday’s change. |
| I, integration | `d` rounds of subtracting adjacent values | Fit daily changes and add the predicted change to the last sales count. |
| MA, moving average | `q` previous errors | Use the unexpected part of yesterday’s change. |

The name **MA** can be confusing. The seven-day [moving average](/foldy/docs/forecast/#start-with-a-benchmark) averaged **sales**. Within ARIMA the model learns weights for previous **forecast errors**. Differencing helps when changes are more stable than the original levels. Too many differences can create artificial correlations.

## Recover a model you know

Try `[0, 1, 0]` without a constant. The model works with changes and expects zero growth each time. If we sold five copies today, how many will it predict for tomorrow?

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const history = Frame.fromRows([2, 4, 3, 4, 7, 8, 5].map((copies, day) => ({ day, copies })))
const daily = Forecast.series({
  requires: { day: Schema.Number, copies: Schema.Number },
  time: $ => $.day, value: $ => $.copies,
})
class Walk extends Forecast.Arima("lesson/Walk", {
  ...daily, version: 1, order: [0, 1, 0],
}) {}

const run = Effect.gen(function*() {
  const model = yield* Walk.fit(history)
  return yield* Frame.collect(yield* model.predict({ horizon: 3 }))
})
console.table(await Effect.runPromise(run.pipe(Effect.provide(Frame.local))))
```

The three predictions are **5, 5, 5**. This is the naive forecast. Its interval widens as future changes accumulate. Add `constant: true` to fit a daily drift of `(5 − 2) / 6 = 0.5`. You will get **5.5, 6, 6.5**. The drift benchmark also includes the uncertainty of estimating the slope in its interval.

## Forecast a change

The forecast for Monday is **about five copies**. Sunday’s drop was large, but the model already expected a decline. After allowing for past errors, its prediction is close to Sunday’s sales.

<details>
<summary>How the model arrived at 5.08 copies</summary>

[changes.ts](/foldy/docs/examples/forecast/changes.md) fits `[1, 1, 1]` to the first 77 days. On Sunday the last change was −5 and the fitted innovation was about −2.159. The two coefficients were about 0.366 and −0.885. Monday’s estimate is `5 + 0.366 × (−5) − 0.885 × (−2.159)`, about **5.08 copies**. Further steps use predicted changes and zero for future innovations.

Foldy uses nonseasonal conditional least squares, conditioning on the first `p` values after differencing and using zero earlier innovations. It constrains the AR part to be stationary and the MA part to be invertible. A different initialization or full maximum likelihood can give different estimates.

</details>

## Look for a pattern left behind

Starting after day 28, forecast just tomorrow, then advance one day and refit. This gives 49 one-step errors through day 77, one for each day. Compare their [autocorrelations](/foldy/docs/diagnostics.md). A lag of seven pairs Monday with Monday, Tuesday with Tuesday and so on.

[Open the interactive example](/foldy/docs/arima/#demo-arima)

At lag seven, ARIMA’s error correlation is about **0.59**. A miss in one direction tends to recur the following week. For Holt–Winters the value is about **−0.24**. This is a clue about weekly structure. It takes [a separate check of weekly orders](/foldy/docs/backtesting.md) to decide which forecast to use.

[ARIMA models and differencing](https://otexts.com/fpp3/arima.html) · [Conditional sum of squares in R](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/arima.html) · [Supported orders](/foldy/docs/forecast-api.md)

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.Arima`](/foldy/docs/reference/forecast/Forecast.Arima.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
