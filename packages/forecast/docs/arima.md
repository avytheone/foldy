# Learning from yesterday’s error

On Saturday of week 11, Side B sold ten copies of Relay. On Sunday the shop sold five. What can a drop of five tell us about Monday?

## Read the three numbers

ARIMA describes a series through its past values and innovations. An **innovation** is the part of a new observation the model could not predict one step earlier. The order `[p, d, q]` tells Foldy what to use.

| Term | Setting | Meaning in ARIMA(1,1,1) |
| --- | --- | --- |
| AR, autoregression | `p` previous values | Use yesterday’s change. |
| I, integration | `d` rounds of differencing | Fit daily changes and add them back to the last sales count. |
| MA, moving average | `q` previous innovations | Use yesterday’s unexpected change. |

The MA term weights **innovations**. The seven-day [moving average](README.md) averaged **sales**. With `d = 0` the AR term uses sales directly. Differencing is useful when changes are more stable than the original levels. Too many differences can create artificial correlations.

## Recover a model you know

Set both lag orders to zero. With one difference and no constant, the best change under this model is zero at each future step. Try to name the equivalent benchmark before running the example.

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

[changes.ts](../examples/changes.ts) fits `[1, 1, 1]` to the first 77 days. On Sunday the last change was −5 and the fitted innovation was about −2.159. The two coefficients were about 0.366 and −0.885. Monday’s estimate is `5 + 0.366 × (−5) − 0.885 × (−2.159)`, about **5.08 copies**. Further steps use predicted changes and zero for future innovations.

Foldy uses nonseasonal conditional least squares, conditioning on the first `p` values after differencing and using zero earlier innovations. It constrains the AR part to be stationary and the MA part to be invertible. A different initialization or full maximum likelihood can give different estimates.

## Look for a pattern left behind

Starting after day 28, forecast just tomorrow, then advance one day and refit. This gives 49 one-step errors through day 77, one for each day. Compare their [autocorrelations](../../stats/docs/diagnostics.md). A lag of seven pairs Monday with Monday, Tuesday with Tuesday and so on.

<!-- interactive -->

At lag seven, ARIMA’s error correlation is about **0.59**. A miss in one direction tends to recur the following week. For Holt–Winters the value is about **−0.24**. This is a clue about weekly structure. It takes [a separate check of weekly orders](backtesting.md) to decide which forecast to use.

[ARIMA models and differencing](https://otexts.com/fpp3/arima.html) · [Conditional sum of squares in R](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/arima.html) · [Supported orders](forecast-api.md)
