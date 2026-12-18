import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Effect, Schema } from "effect"

export const orders = [
  38, 46, 54, 49, 46, 51, 60, 54, 53, 56, 64, 69, 65,
  58, 66, 63, 69, 78, 88, 84, 71, 77, 82, 91, 93,
]
const history = Frame.fromRows(orders.map((count, day) => ({ day, count })))

class Demand extends Forecast.Drift("Demand", {
  version: 1,
  requires: { day: Schema.Int, count: Schema.Int },
  time: $ => $.day,
  value: $ => $.count,
}) {}

export const demand = await Effect.runPromise(
  Demand.fit(history).pipe(Effect.provide(Frame.local)),
)
export const predict = (horizon: number) => demand.predict({
  horizon, confidence: 0.8,
}).pipe(Effect.flatMap(Frame.collect), Effect.provide(Frame.local))
