# `@foldy/forecast`

Forecast a regularly spaced time series from a typed Foldy frame. Compare nine methods on historical data, from a seasonal baseline to Holt–Winters and ARIMA. Ask for each future step or the sum over a horizon.

[Evaluate a forecast](https://avytheone.github.io/foldy/docs/evaluate-forecast/) · [Forecast sales](https://avytheone.github.io/foldy/docs/forecast/) · [Examples](https://avytheone.github.io/foldy/docs/examples/?pkg=forecast&format=repo) · [API](https://avytheone.github.io/foldy/docs/reference/#forecast) · [npm](https://www.npmjs.com/package/@foldy/forecast) · [На русском](README.ru.md)

**Experimental public preview. Breaking changes are possible before 1.0.** [Release notes](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.md)

## Install

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/stats@0.1.0 @foldy/forecast@0.1.0
```

Use the same version for all Foldy packages in a project.

Save the program below as `main.ts` in an ESM project and run `node main.ts` on Node.js 24 or `bun main.ts`.

## Seven days, one purchase order

For a baseline, repeat the previous week. The two weeks below both start on Monday. [`Forecast.SeasonalNaive`](https://avytheone.github.io/foldy/docs/reference/forecast/Forecast.SeasonalNaive/) uses the latest observation for each weekday.

![Seven daily forecasts. Saturday peaks at 10 copies. The weekly total is 35.](docs/example.svg)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const units = [2, 4, 3, 4, 7, 8, 5, 4, 3, 3, 4, 6, 10, 5]
const history = Frame.fromRows(units.map((sold, i) => ({ day: i + 1, sold })))

class LastWeek extends Forecast.SeasonalNaive("shop/LastWeek", {
  version: 1, period: 7,
  requires: { day: Schema.Int, sold: Schema.Int },
  time: $ => $.day, value: $ => $.sold,
}) {}

const plan = Effect.gen(function*() {
  const model = yield* LastWeek.fit(history)
  const days = yield* Frame.collect(yield* model.predict({ horizon: 7 }))
  const week = yield* model.total({ horizon: 7 })
  return { daily: days.map(d => d.prediction), total: week.prediction }
})

console.log(JSON.stringify(await Effect.runPromise(plan.pipe(Effect.provide(Frame.local)))))
```

```json
{"daily":[4,3,3,4,6,10,5],"total":35}
```

**The forecast is 10 copies for Saturday and 35 for the week.** Use `model.predict` for daily staffing and `model.total` for a weekly order. To quantify uncertainty in the sum, read the bounds returned by `total`. Adding daily interval endpoints gives a different quantity.

## Before trusting a forecast

- Here `i + 1` works because every day is present. Keep the original numeric day keys in real data. The fit rejects gaps and duplicates, but renumbering rows can hide a missing day. Zero sales and an unobserved day have different meanings.
- Two weeks illustrate the arithmetic. [Replay past orders](https://avytheone.github.io/foldy/docs/backtesting/) on a longer series with [`Forecast.backtest`](https://avytheone.github.io/foldy/docs/reference/forecast/Forecast.backtest/). For a weekly order every Sunday, set `horizon: 7`, `stride: 7` and choose the first Sunday cutoff.
- Training and evaluation hold the selected history in memory. Use `maxRows` to cap history and `maxPredictions` to cap evaluation output.

[Share fields across models](https://avytheone.github.io/foldy/docs/examples/forecast/week-11/) · [Fit level, trend and seasonality](https://avytheone.github.io/foldy/docs/smoothing/) · [Save a purchase plan](https://avytheone.github.io/foldy/docs/examples/forecast/next-week/)

## Run from source

[Clone the repository](https://avytheone.github.io/foldy/docs/start/) and run `bun install --frozen-lockfile` at its root.

To compare all nine methods on a longer series, run the backtest below.

```sh
bun packages/forecast/examples/backtest.ts
```

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
