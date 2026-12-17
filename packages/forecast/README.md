# `@foldy/forecast`

[Forecast sales](https://avytheone.github.io/foldy/docs/forecast/) · [API](https://avytheone.github.io/foldy/docs/forecast-api/) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [На русском](README.ru.md)

Forecast one regular time series from a typed Foldy frame. Predict each day and the weekly sum, then replay earlier orders using only the sales available at each cutoff.

| Guide | API | Example |
| --- | --- | --- |
| [Order for a week](https://avytheone.github.io/foldy/docs/forecast/) | [`Forecast.SeasonalNaive`](https://avytheone.github.io/foldy/docs/forecast-api/#Forecast.SeasonalNaive) | [relay.ts](https://avytheone.github.io/foldy/docs/examples/forecast/relay/) |
| [Smoothing](https://avytheone.github.io/foldy/docs/smoothing/) | [`Forecast.HoltWinters`](https://avytheone.github.io/foldy/docs/forecast-api/#Forecast.HoltWinters) | [components.ts](https://avytheone.github.io/foldy/docs/examples/forecast/components/) |
| [Changes and errors](https://avytheone.github.io/foldy/docs/arima/) | [`Forecast.Arima`](https://avytheone.github.io/foldy/docs/forecast-api/#Forecast.Arima) | [changes.ts](https://avytheone.github.io/foldy/docs/examples/forecast/changes/) |
| [Backtesting](https://avytheone.github.io/foldy/docs/backtesting/) | [`Forecast.backtest`](https://avytheone.github.io/foldy/docs/forecast-api/#Forecast.backtest) | [backtest.ts](https://avytheone.github.io/foldy/docs/examples/forecast/backtest/) |
| [Purchase plan](https://avytheone.github.io/foldy/docs/backtesting/) | [`model.total`](https://avytheone.github.io/foldy/docs/forecast-api/#model.total) | [next-week.ts](https://avytheone.github.io/foldy/docs/examples/forecast/next-week/) |

## Repeat the previous week

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const sales = [2, 4, 3, 4, 7, 8, 5, 4, 3, 3, 4, 6, 10, 5]
const history = Frame.fromRows(sales.map((copies, i) => ({ day: i + 1, copies })))

class LastWeek extends Forecast.SeasonalNaive("shop/LastWeek", {
  version: 1, period: 7,
  requires: { day: Schema.Number, copies: Schema.Number },
  time: $ => $.day, value: $ => $.copies,
}) {}

const program = Effect.gen(function*() {
  const model = yield* history.pipe(LastWeek.fit)
  const days = yield* model.predict({ horizon: 7 })
  const total = yield* model.total({ horizon: 7 })
  return { days: yield* Frame.collect(days), total }
})
console.log(await Effect.runPromise(program.pipe(Effect.provide(Frame.local))))
```

The next seven forecasts are **4, 3, 3, 4, 6, 10, 5**, totaling 35 copies. The interval for a sum accounts for shared errors across days. Two weeks of history are too little to assess calibration.

## Run locally

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

Run the examples from the repository root. The library uses `@foldy/frame`, `@foldy/stats` and Effect.

```sh
bun install --frozen-lockfile
bun packages/forecast/examples/relay.ts
bun packages/forecast/examples/backtest.ts
bun packages/forecast/examples/next-week.ts
```

Use unique numeric keys at a fixed step. Missing observations and gaps fail the fit. Training and evaluation hold the history in memory. Use `maxRows` to bound the input and `maxPredictions` to bound the evaluation output.
