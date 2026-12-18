# Why Saturday stands out

**Exponential smoothing** updates an estimate as new measurements arrive. Recent observations get more weight and earlier ones gradually fade. Use it when the usual level changes over time. How quickly should one new observation change your mind?

**Exponential smoothing**. Our previous estimate was 40 ms. The next request took 100 ms. How much weight should one new reading get?

- 20% new → 52 ms. The new estimate moves one fifth of the way from 40 to 100. Most of the past estimate survives.
- 80% new → 88 ms. A large weight follows a slowdown quickly. A single unusual request can also set off a false alarm.

Saturdays are busy at Side B. Even Mondays sell more copies now than they did two months ago. To forecast the next Saturday, separate the current sales level, the growth per day and the weekday effect.

## Take a forecast apart

A **trend** is a persistent rise or fall. **Seasonality** is a pattern that repeats on a schedule. Holt’s method follows the level and trend. Holt–Winters adds a separate adjustment for each point in the cycle. You need repeated cycles to learn those adjustments.

**Trend and seasonality**. Traffic grows by 10 visits a week. Every Friday there are 50 more visits than on a normal day.

- Mon → next Mon → +10. Comparing the same weekday a week apart brings out the trend.
- Thu → Fri → +50. The extra Friday traffic repeats each week. Carrying that rise into Saturday would overstate demand.

Use the full twelve weeks to forecast week 13. Select Monday, then Saturday. The shop starts from the same **level** of 5.666 copies per day. Growth adds about 0.051 copies per day. The **seasonal effect** takes away 1.824 on Monday and adds 3.580 on Saturday.

[Open the interactive example](/foldy/docs/smoothing/#demo-smoothing)

For Saturday the components are approximately `5.666 + 6 × 0.05075 + 3.580 = 9.55` copies. Monday is only one step ahead and comes to 3.89. The model keeps fractions until the shop decides how many records to order. Run [components.ts](/foldy/docs/examples/forecast/components.md) to see all seven calculations at full precision.

## Update one number at a time

Start with **simple exponential smoothing** (`Forecast.Ses`). After each sale day, adjust your previous estimate by a fraction `alpha` of the error. A larger weight reacts faster.

Take Monday’s two copies as the initial level. Tuesday sold four. With `alpha = 0.5`, the level becomes `2 + 0.5 × (4 − 2) = 3`. Wednesday sold three, so the estimate stays at three. Work through the rest of week 10, then check your answer against the chart.

[Open the interactive example](/foldy/docs/smoothing/#demo-forecast-level)

Why does Monday’s forecast fall as you move the weight from 0.5 to 1? Saturday sold eight copies and Sunday sold just five. At a weight of 0.5 the level ends Saturday at 6.625. Sunday moves it halfway toward five. At a weight of 1 the Saturday peak is forgotten.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const history = Frame.fromRows([2, 4, 3, 4, 7, 8, 5].map((copies, day) => ({ day, copies })))
const daily = Forecast.series({
  requires: { day: Schema.Number, copies: Schema.Number },
  time: $ => $.day, value: $ => $.copies,
})
class Level extends Forecast.Ses("lesson/Level", { ...daily, version: 1, alpha: 0.5 }) {}
class Trend extends Forecast.Holt("lesson/Trend", { ...daily, version: 1, damping: 0.95 }) {}

const report = Effect.gen(function*() {
  const level = yield* Level.fit(history)
  const trend = yield* Trend.fit(history)
  return [level.parameters, trend.parameters]
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

The final level is **5.8125**. Simple smoothing predicts this value at every horizon. Set `alpha` to 1 to recover Sunday’s five, or to 0 to keep Monday’s two. Use `Forecast.series` to share typed selectors across methods.

## Carry growth into tomorrow

**Holt’s method** (`Forecast.Holt`) keeps a second number, the daily slope. The next estimate is the current level plus the slope. A new observation can change both. The `beta` weight controls how quickly the slope follows changes in the level.

With damping 0.95, the first step adds `0.95 × slope`, the next adds `0.95² × slope` and so on. With the default damping of 1, each step adds the same amount. Neither version knows that the sixth day is Saturday.

## Add a repeating cycle

**Additive Holt–Winters** (`Forecast.HoltWinters`) keeps seven weekday effects when `period` is 7. A new Saturday updates the level, the slope and the Saturday effect. The seasonal weight is `gamma`. Use this model when the weekly rise and fall is reasonably stable in copies. A shop whose Saturday sales always double as the level grows may need a different seasonal model.

Foldy initializes from two full cycles and needs at least one further observation. It estimates omitted weights by minimizing squared one-step errors after initialization. Fixed weights stay fixed. In [components.ts](/foldy/docs/examples/forecast/components.md) all three weights are learned again at each training cutoff.

Try the [first chart](/foldy/docs/forecast/#try-the-order-before-seeing-the-sales) with Holt and Holt–Winters. Then see [how ARIMA learns from past changes and mistakes](/foldy/docs/arima.md).

[Exponential smoothing and ETS intervals](https://otexts.com/fpp3/exponential-smoothing.html) · [Weights and initialization](/foldy/docs/forecast-api.md)

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Forecast.series`](/foldy/docs/reference/forecast/Forecast.series.md) · [`Forecast.Ses`](/foldy/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.Holt`](/foldy/docs/reference/forecast/Forecast.Holt.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
