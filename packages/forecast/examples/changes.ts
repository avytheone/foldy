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
