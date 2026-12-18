# Replay seven Sunday orders

A **backtest** replays decisions you could have made in the past. Hide the future, fit on earlier observations and predict the next period. Reveal the actual values and repeat at several dates. Use the same dates and forecast horizon for every method.

**Rolling backtest**. Monday through Thursday brought 8, 10, 7 and 9 jobs. Always predict yesterday's count. Move the forecast date forward.

- Tuesday → 8 predicted · 10 actual. Only Monday was known. We were 2 short.
- Wednesday → 10 predicted · 7 actual. Tuesday now belongs to the history. We overestimated by 3.
- Thursday → 7 predicted · 9 actual. Another miss by 2. Compare the three errors with those of a second rule on the same dates.

The supplier needs an order for the **whole week**. The shift manager needs to know how busy the shop will be **each day**. Here we use sales of one album as a stand-in for workload. A real roster would also need foot traffic and service times. Pick an error measure for each decision in advance. We have already seen the complete sales log in earlier lessons. Now reconstruct the choice at the end of day 77. Only weeks 5–11 enter the comparison. The program opens week 12 after fixing the two methods. If seeing those sales influenced your own choice, reserve a new week for an independent test.

## Stand at the counter on Sunday

Start with 28 days of sales. Forecast the next seven days in one go. Now move forward by a week and refit with the newly available observations. This is a **rolling-origin backtest**. The forecast origin is the last day the shop has seen.

| Order | Training days | Test days |
| --- | --- | --- |
| First | 1–28 | 29–35 |
| Second | 1–35 | 36–42 |
| Seventh | 1–70 | 71–77 |
| Final check | 1–77 | 78–84 |

[backtest.ts](/foldy/docs/examples/forecast/backtest.md) compares all nine methods on the same seven weeks. Every fit, including estimation of smoothing weights, uses only its training window. Switch between weekly and daily errors. A shorter bar means a smaller mean absolute error (MAE).

[Open the interactive example](/foldy/docs/backtesting/#demo-backtesting)

For weekly totals **ARIMA** comes first with a mean absolute error of **0.87 copies**. Simple smoothing follows at 1.07 and Holt–Winters at 1.10. Switch the chart to daily sales. Now **Holt–Winters** leads with a daily MAE of **0.65 copies**. ARIMA’s daily MAE is 1.57. A forecast that is high on Monday and low on Saturday can get the total right when the errors cancel out.

The seven-day average and the previous-week forecast tie on weekly totals because each repeats the same total. Their daily errors are 1.54 and 0.88 copies respectively.

## Check the arithmetic

Choose an **error metric** that matches your decision. For staffing each day, count the size of each day’s miss regardless of sign. For one order covering a whole week, compare weekly totals. Early and late errors can cancel in the total.

**Daily errors and errors in totals**. We expected 10 tickets each day. There were 15 on Monday and 5 on Tuesday.

- Staff per day → Off by 5 each day. Monday is understaffed and Tuesday is overstaffed. For daily staffing both misses matter.
- Two-day quota → 20 out of 20. A two-day allowance of 20 tickets is exactly right. The errors cancel when we add the days.

Take only weeks 9 through 11. The totals are 32, 33 and 35. Repeating the previous week misses by one copy, then two. Weekly MAE is `(1 + 2) / 2 = 1.5`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const copies = [
  3, 2, 4, 3, 6, 9, 5,
  2, 4, 3, 4, 7, 8, 5,
  4, 3, 3, 4, 6, 10, 5,
]
const sales = Frame.fromRows(copies.map((copies, i) => ({ day: i + 57, copies })))
class LastWeek extends Forecast.SeasonalNaive("lesson/LastWeek", {
  version: 1, period: 7,
  requires: { day: Schema.Number, copies: Schema.Number },
  time: $ => $.day, value: $ => $.copies,
}) {}

const program = Effect.gen(function*() {
  const report = yield* sales.pipe(Forecast.backtest(LastWeek, {
    initial: 7, horizon: 7, stride: 7, scalePeriod: 7,
  }))
  return {
    daily: report.metrics.mae,
    weekly: report.totalMetrics.mae,
    mase: report.metrics.mase,
    orders: yield* Frame.collect(report.totals),
  }
})
console.log(await Effect.runPromise(program.pipe(Effect.provide(Frame.local))))
```

The absolute daily errors add up to 13 across 14 days. The daily MAE is about 0.93. One value cannot be computed here. With just seven training days there is no pair seven days apart to scale the first error, so the overall `mase` is `null`.

## Read the report

**MAE** tells you how far off a prediction is on average, ignoring the sign. **RMSE** gives extra weight to large misses. **Bias** keeps the signs and shows whether you tend to predict too much or too little. In Foldy a positive bias means the forecast was too low **on average**. For errors of −1, −1, −1 and +11 the bias is +2, even though three of the four forecasts were too high.

**MAE, RMSE and bias**. Compare four daily errors, measured as actual minus forecast. Which measure can be zero even when every day is wrong?

- 2, 2, 2, 2 → MAE 2 · RMSE 2 · bias +2. Every forecast is two units too low. The misses point the same way.
- 0, 0, 0, 8 → MAE 2 · RMSE 4 · bias +2. Three days were exact. One miss accounts for all the bias. RMSE penalizes the spike more.
- −2, 2, −2, 2 → MAE 2 · RMSE 2 · bias 0. Opposite errors cancel in the mean signed error. Every individual forecast is still off by two.

To compare series measured in different units, try [MASE](https://otexts.com/fpp3/toolbox.html#scaled-errors). It expresses errors in units of a simple rule’s average miss on the training data. If that rule missed by four tickets on average during training and your model misses by two on the test period, the scaled error is 0.5. To compare two forecasts directly, still test both on the same dates.

- `metrics` scores the individual predictions. `byHorizon` separates the first day ahead from the second and so on. With Sunday orders the sixth step always lands on Saturday. The Saturday MAE is 0.91 copies for Holt–Winters and 3.95 for ARIMA.
- `totalMetrics` scores one sum per order. An error is actual minus forecast, so positive `bias` means the shop underestimates demand on average. RMSE gives more weight to large misses. `totalMetrics` has no MASE field. Look for `mase` in `metrics` and the scores in `byHorizon`. At each cutoff the scale is the mean absolute change a chosen lag apart in that training window.
- `predictions` and `totals` are local frames. Inspect individual misses, or group them by origin. If `stride` is shorter than `horizon`, the same day can be evaluated from several origins.
- `coverage` measures how often the observed value fell inside an available interval. Count hits for the 80% intervals in weeks 5–11.

## Find the missing weekday

A **prediction interval** is a range for a future observation. To check a model aiming for 80% **coverage**, count how often the actual values fell inside the ranges it issued in advance. Also check how wide they were and when the model missed.

**Prediction interval coverage**. In ten past forecasts, the actual values were 4, 5, 6, 6, 7, 7, 8, 8, 9 and 12. Try two ranges.

- From 5 to 9 → 80%. Eight observations fit. The misses are 4 and 12. Ten checks are just a first indication.
- From 0 to 100 → 100%. All ten fit, but the range is too wide to plan staffing. Coverage alone rewards very wide ranges.

ARIMA covered 40 out of 49 observations with its 80% intervals. That’s about 82%. Can the shop rely on the Saturday forecast? Read down the Saturday column, then switch models.

[Open the interactive example](/foldy/docs/backtesting/#demo-forecast-coverage)

All seven Saturdays sold **more than ARIMA’s upper bound**. Holt–Winters had fewer hits overall, 35 out of 49, yet it covered three of the seven Saturdays. Overall coverage can hide a systematic error on the busiest day. Use a longer independent history to assess calibration.

The [rolling-origin procedure](https://otexts.com/fpp3/toolbox.html) assumes all inputs at each cutoff were available then. Check your own preprocessing for future information, especially interpolation and centered windows.

## Check the choice on the holdout week

Pick ARIMA for the order and Holt–Winters for the roster. Return to the [first chart](/foldy/docs/forecast/#try-the-order-before-seeing-the-sales), select week 12 and compare both forecasts with the receipts.

ARIMA predicted **35.80** copies for the week. The shop sold **38**. The daily MAE for Holt–Winters was **0.31** copies and its total forecast was **37.81**. This week the seasonal model came closer on the total too. Changing the choice now would make this week part of model selection. An independent check would then require fresh sales.

## Place the order

Fit both models on all 84 days. [next-week.ts](/foldy/docs/examples/forecast/next-week.md) saves them in one JSON document via `Changes.Fitted` and `Demand.Fitted`. Two services in one `Layer` let us call `Changes.total` for the order and `Demand.predict` for the roster.

| Week 13 decision | Method | Forecast to use |
| --- | --- | --- |
| How many copies should arrive on Monday? | ARIMA | Expect **39.05** sales for the week. |
| When should we add staff? | Holt–Winters | Expect **9.55** sales on Saturday and **3.89** on Monday. |

The seven daily Holt–Winters predictions add up to 40.30. This differs from the ARIMA forecast because we chose different models for the two decisions. If inventory and staffing must use a consistent total, use one model for both.

For a simple purchasing rule, round 39.05 up once to 40 and subtract the one copy left. Order **39 copies** at $12 each, or **$468**. This assumes a new budget for the week, delivery before opening and no other incoming stock.

The central 80% ARIMA prediction interval for the sum is about **26.62 to 51.49**. A surprise on Monday can carry into Tuesday. The sum accounts for these shared errors. Adding seven daily upper limits would answer a different question.

That rule carries no service-level guarantee. If turning away a customer is more expensive than keeping a record on the shelf, compare the cost of shortages and leftovers on past orders. The normal intervals here are approximations for continuous values and can include negative counts.

[All settings and error types](/foldy/docs/forecast-api.md) · [Stockout risk with a count distribution](/foldy/docs/distributions.md)

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## Your decision

Two models both predict 35 sales in a week. One predicts five every day. The other predicts ten on Saturday. The shop sold ten on Saturday and 35 in total. Which model wins?

Both match the weekly total. The second matches Saturday. For a daily score we need the other six errors. To pick a future rule, repeat the comparison across multiple cutoffs and keep a final period untouched. A stock decision also needs the cost of missing a sale.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Forecast.SeasonalNaive`](/foldy/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.backtest`](/foldy/docs/reference/forecast/Forecast.backtest.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
