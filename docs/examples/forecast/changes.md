# Find a weekly pattern in forecast errors

Check 49 one-day forecasts. For ARIMA(1,1,1), the correlation between errors seven days apart is about 0.59. Compare the seasonal model on the same days.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/forecast/examples/changes.ts
```

When copying this program, include these files in the same folder.

- [relay.ts](/foldy/docs/examples/forecast/relay.md)
- [components.ts](/foldy/docs/examples/forecast/components.md)

[forecast/examples/changes.ts](https://github.com/avytheone/foldy/blob/main/packages/forecast/examples/changes.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Stats } from "@foldy/stats"
import { Demand } from "./components.ts"
import { daily, history } from "./relay.ts"

// Model day-to-day changes using yesterday's change and yesterday's innovation.
export class Changes extends Forecast.Arima("side-b/Changes", {
  ...daily, version: 1, order: [1, 1, 1],
}) {}

export const check = Effect.gen(function*() {
  const training = history.pipe(Frame.limit(77))
  const model = yield* training.pipe(Forecast.fit(Changes))
  const diagnostics = Effect.fnUntraced(function*(candidate: typeof Changes | typeof Demand) {
    const { predictions } = yield* candidate.backtest(training, { initial: 28, horizon: 1 })
    const { lags } = yield* Stats.autocorrelation(predictions, {
      time: $ => $.time, value: $ => $.error, lags: 7,
    })
    return lags
  })
  return { parameters: model.parameters, changes: yield* diagnostics(Changes), seasonal: yield* diagnostics(Demand) }
})

if (import.meta.main) {
  const { parameters, changes, seasonal } = await Effect.runPromise(check.pipe(Effect.provide(Frame.local)))
  console.log(parameters)
  console.table(changes.map(({ lag, acf }, i) => ({ lag, arima: acf, holtWinters: seasonal[i]!.acf })))
}
```

Jobs are piling up in a queue. How many will be waiting in a minute? Autoregression uses past values of the quantity you want to predict. If a queue usually drains slowly, its length right now tells you something about the next minute.

[How autoregression uses the past](/foldy/docs/arima.md)

## API in this code

[`Forecast.Arima`](/foldy/docs/reference/forecast/Forecast.Arima.md) · [`Frame.limit`](/foldy/docs/reference/frame/Frame.limit.md) · [`Forecast.fit`](/foldy/docs/reference/forecast/Forecast.fit.md) · [`Stats.autocorrelation`](/foldy/docs/reference/stats/Stats.autocorrelation.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
