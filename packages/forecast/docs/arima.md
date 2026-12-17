# How autoregression uses the past

Jobs are piling up in a queue. How many will be waiting in a minute? **Autoregression** uses past values of the quantity you want to predict. If a queue usually drains slowly, its length right now tells you something about the next minute.

<!-- idea:autoregression -->

How does the model know how quickly the queue drains? During training it looks at pairs of consecutive readings and learns how much weight to give the previous one. If a spike of 16 jobs typically leaves 8 extra jobs a minute later, that weight will be near one half. Take measurements of **one queue at regular intervals**, say once a minute. Start with a lookback of one step. After training, the latest reading is then enough to make a prediction.

What if there is no pattern after a spike? An [average of recent readings](README.md#start-with-a-benchmark) may do better. If spikes recur every Monday, try [repeating last week](README.md). A [backtest](backtesting.md) will show how the rules compare over the time you care about.

## Read the three numbers

Side B sold ten copies of Relay on Saturday and five on Sunday. Which clue is most useful for Monday? The five copies sold? The drop of five? Or how far Sunday fell short of what we expected?

**ARIMA** can combine three clues. It can use recent values, work with the changes between them, and correct for recent surprises. A one-step forecast error is called an **innovation**. If we expected seven sales on Sunday and saw five, the error is −2.

<!-- idea:innovation -->

In Foldy, `order: [p, d, q]` chooses the clues. For autoregression using just the previous value, set `[1, 0, 0]`. With `d = 0` Foldy includes a constant by default (`constant: true`). For the shop, try all three clues together.

| Term | What to choose | Example for `[1, 1, 1]` |
| --- | --- | --- |
| AR, autoregression | `p` previous values | Use yesterday’s change. |
| I, integration | `d` rounds of subtracting adjacent values | Fit daily changes and add the predicted change to the last sales count. |
| MA, moving average | `q` previous errors | Use the unexpected part of yesterday’s change. |

The name **MA** can be confusing. The seven-day [moving average](README.md#start-with-a-benchmark) averaged **sales**. Within ARIMA the model learns weights for previous **forecast errors**. Differencing helps when changes are more stable than the original levels. Too many differences can create artificial correlations.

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

[changes.ts](../examples/changes.ts) fits `[1, 1, 1]` to the first 77 days. On Sunday the last change was −5 and the fitted innovation was about −2.159. The two coefficients were about 0.366 and −0.885. Monday’s estimate is `5 + 0.366 × (−5) − 0.885 × (−2.159)`, about **5.08 copies**. Further steps use predicted changes and zero for future innovations.

Foldy uses nonseasonal conditional least squares, conditioning on the first `p` values after differencing and using zero earlier innovations. It constrains the AR part to be stationary and the MA part to be invertible. A different initialization or full maximum likelihood can give different estimates.

</details>

## Look for a pattern left behind

Starting after day 28, forecast just tomorrow, then advance one day and refit. This gives 49 one-step errors through day 77, one for each day. Compare their [autocorrelations](../../stats/docs/diagnostics.md). A lag of seven pairs Monday with Monday, Tuesday with Tuesday and so on.

<!-- interactive -->

At lag seven, ARIMA’s error correlation is about **0.59**. A miss in one direction tends to recur the following week. For Holt–Winters the value is about **−0.24**. This is a clue about weekly structure. It takes [a separate check of weekly orders](backtesting.md) to decide which forecast to use.

[ARIMA models and differencing](https://otexts.com/fpp3/arima.html) · [Conditional sum of squares in R](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/arima.html) · [Supported orders](forecast-api.md)

[Why a record shop? Introduction to the Side B course](../../frame/docs/side-b.md)
