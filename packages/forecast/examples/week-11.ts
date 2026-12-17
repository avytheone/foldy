import { Forecast } from "@foldy/forecast"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"
import { Effect, Schema } from "effect"
import { history } from "./relay.ts"

const Sale = Schema.Struct({ day: Schema.Int, copies: Schema.Int }).pipe(Selection.withOptics)
export const daily = Forecast.series({
  requires: Sale.fields,
  time: Sale.optic("day"),
  value: Sale.optic($ => $.copies),
})

// Sunday close. Keep all days through week 10, including days with zero sales.
const { time, value } = daily
export const through = (day: number) => Selection.where(time.when(t => t.lte(day))).select(time, value)
export const volume = Stats.describe(value)
export class Weekly extends Forecast.SeasonalNaive("side-b/Weekly", { ...daily, version: 1, period: 7 }) {}

export const week11 = Frame.withMaterialized(history.pipe(Frame.select(through(70))), sample =>
  Effect.gen(function*() {
    const { n, mean } = yield* sample.pipe(volume)
    const model = yield* sample.pipe(Forecast.fit(Weekly))
    const week = yield* model.total({ horizon: 7 })
    return { n, mean, from: week.startTime, to: week.endTime, expected: week.prediction }
  }),
)

if (import.meta.main) console.log(await Effect.runPromise(week11.pipe(Effect.provide(Frame.local))))
