import { Effect, Schema } from "effect"
import { Columns, Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { regular } from "./pilot.ts"

// Before a shift we have a traffic forecast. Plays are only known afterwards.
class ShiftSales extends Stats.Ols("side-b/ShiftSales", {
  version: 1,
  requires: { visitors: Schema.Number },
  trainOnly: { booth: Schema.Number },
  as: "sales",
  response: $ => $.booth,
  predictors: $ => ({ visitors: $.visitors }),
}) {}

export const forecast = ShiftSales.fit(regular)

if (import.meta.main) {
  const report = Effect.gen(function*() {
    const fit = yield* forecast
    const predictors = { visitors: 30 }
    const mean = yield* Stats.estimate(fit, { predictors })
    const next = yield* Stats.estimate(fit, { predictors, interval: "prediction" })
    const schedule = Frame.fromRows([{ slot: "early", visitors: 25 }, { slot: "late", visitors: 40 }])
    const plan = schedule.pipe(
      fit.predict,
      Columns.select($ => ({ slot: $.slot, sales: $.sales })),
    )
    return { slope: fit.coefficients.visitors, rSquared: fit.rSquared, mean, next, schedule: yield* Frame.collect(plan) }
  })
  console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
}
