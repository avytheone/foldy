import { Effect } from "effect"
import { Columns, Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { regular } from "./pilot.ts"

// Before a shift we have a traffic forecast. Plays are only known afterwards.
export const forecast = regular.pipe(Stats.ols({
  response: $ => $.booth,
  predictors: $ => ({ visitors: $.visitors }),
}))

if (import.meta.main) {
  const report = Effect.gen(function*() {
    const fit = yield* forecast
    const predictors = { visitors: 30 }
    const mean = yield* Stats.estimate(fit, { predictors })
    const next = yield* Stats.estimate(fit, { predictors, interval: "prediction" })
    const schedule = Frame.fromRows([{ slot: "early", expected: 25 }, { slot: "late", expected: 40 }])
    const plan = schedule.pipe(
      Stats.predict(fit, { as: "sales", predictors: $ => ({ visitors: $.expected }) }),
      Columns.select($ => ({ slot: $.slot, sales: $.sales })),
    )
    return { slope: fit.coefficients.visitors, rSquared: fit.rSquared, mean, next, schedule: yield* Frame.collect(plan) }
  })
  console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
}
