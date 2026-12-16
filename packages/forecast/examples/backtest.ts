import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Changes } from "./changes.ts"
import { Demand } from "./components.ts"
import { daily, history, LastWeek } from "./relay.ts"

export const candidates = {
  mean: Forecast.Mean("side-b/Mean", { ...daily, version: 1 }),
  naive: Forecast.Naive("side-b/Yesterday", { ...daily, version: 1 }),
  drift: Forecast.Drift("side-b/Drift", { ...daily, version: 1 }),
  movingAverage: Forecast.MovingAverage("side-b/Average", { ...daily, version: 1, window: 7 }),
  seasonalNaive: LastWeek,
  ses: Forecast.Ses("side-b/Level", { ...daily, version: 1 }),
  holt: Forecast.Holt("side-b/Trend", { ...daily, version: 1, damping: 0.95 }),
  holtWinters: Demand,
  arima: Changes,
}

// At each Sunday close, forecast Monday through Sunday. Reserve week 12
// for a check after choosing a model on weeks 5–11.
export const schedule = { initial: 28, horizon: 7, stride: 7, scalePeriod: 7, confidence: 0.8 }
export const compare = Frame.withMaterialized(history.pipe(Frame.limit(77)), snapshot =>
  Effect.forEach(Object.entries(candidates), ([name, model]) => Effect.gen(function*() {
    const { metrics, totalMetrics } = yield* snapshot.pipe(Forecast.backtest(model, schedule))
    return { name, weeklyMae: totalMetrics.mae, ...metrics }
  })),
)

// Fix both choices on weeks 5–11 before opening the final week.
const holdout = { ...schedule, initial: 77 }
export const lastCheck = Frame.withMaterialized(history, snapshot => Effect.all({
  weekly: Forecast.backtest(snapshot, Changes, holdout),
  daily: Forecast.backtest(snapshot, Demand, holdout),
}))

if (import.meta.main) {
  const run = Effect.gen(function*() {
    const ranking = yield* compare
    const { weekly, daily } = yield* lastCheck
    return {
      ranking: ranking.sort((a, b) => a.weeklyMae - b.weeklyMae),
      order: yield* Frame.collect(weekly.totals),
      daily: daily.metrics,
    }
  })
  const { ranking, order, daily } = await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))
  console.table(ranking)
  console.table(order)
  console.log("Week 12 daily errors", daily)
}
