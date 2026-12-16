import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ForecastTotal, type Prediction } from "@foldy/forecast"
import { candidates, compare, schedule } from "../../../forecast/examples/backtest.ts"
import { check } from "../../../forecast/examples/changes.ts"
import { components } from "../../../forecast/examples/components.ts"
import { daily, history, sales, weeks } from "../../../forecast/examples/relay.ts"

// Generate every selectable origin with the public model API. The browser
// gets only the small numeric paths and labels needed to redraw the chart.
function path(days: readonly Prediction[], total: ForecastTotal) {
  return {
    daily: days.map(p => p.prediction),
    prediction: total.prediction, lower: total.lower!, upper: total.upper!,
  }
}

const replay = Effect.forEach(Object.entries(candidates), ([name, model]) => Effect.gen(function*() {
  const report = yield* model.backtest(history, schedule)
  const days = yield* Frame.collect(report.predictions)
  const totals = yield* Frame.collect(report.totals)
  const paths = totals.map((total, i) => path(days.slice(i * 7, (i + 1) * 7), total))
  const fit = yield* model.fit(history)
  const next = yield* Frame.collect(yield* fit.predict(schedule))
  paths.push(path(next, yield* fit.total(schedule)))
  // Keep the holdout out of the comparison. The first seven complete
  // horizons are the Sunday orders for weeks 5–11.
  return { name, paths, evaluation: days.slice(0, 7 * schedule.horizon) }
}))

// Show the level after each close. The first sale initializes it, then each
// prefix is the full information available to the shop that evening.
const week10 = sales.slice(63, 70)
const smoothing = Effect.forEach(Array.from({ length: 21 }, (_, i) => i / 20), alpha => Effect.gen(function*() {
  const Level = Forecast.Ses("side-b/Level/" + alpha, { ...daily, version: 1, alpha })
  const levels = [week10[0]!.copies]
  for (let n = 2; n <= week10.length; n++) {
    const fit = yield* Level.fit(Frame.fromRows(week10.slice(0, n)))
    levels.push(fit.parameters.level)
  }
  return { alpha, levels }
}))

const { replayed, ranking, parts, errors, weights } = await Effect.runPromise(
  Effect.all({ replayed: replay, ranking: compare, parts: components, errors: check, weights: smoothing }).pipe(Effect.provide(Frame.local)),
)
export const models = replayed.map(({ name, paths }) => ({ name, paths }))
export const calendars = ["arima", "holtWinters"].map(name => {
  const { evaluation } = replayed.find(model => model.name === name)!
  const days = evaluation.map(({ actual, lower, upper, time }) => {
    if (lower === null || upper === null) throw new Error("Missing prediction interval for day " + time)
    const position = actual < lower ? "below" : actual > upper ? "above" : "inside"
    return { time, actual, lower, upper, position } as const
  })
  return { name, days, hits: days.filter(d => d.position === "inside").length }
})
export { weeks, ranking, parts, errors, weights }
