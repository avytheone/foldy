import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { daily, history } from "./relay.ts"

export class Demand extends Forecast.HoltWinters("side-b/Demand", {
  ...daily, version: 1, period: 7,
}) {}

// Demand continues the trend without damping. Its first stored seasonal
// effect belongs to the next day after training, here a Monday.
export const components = Effect.gen(function*() {
  const model = yield* Demand.fit(history)
  const { level, slope, season } = model.parameters
  const days = yield* Frame.collect(yield* model.predict({ horizon: 7 }))
  return days.map(({ time, horizon, prediction }) => ({
    time, horizon, level, trend: slope * horizon,
    weekday: season[horizon - 1]!, prediction,
  }))
})

if (import.meta.main) console.table(await Effect.runPromise(components.pipe(Effect.provide(Frame.local))))
