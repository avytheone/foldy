import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { regular } from "./pilot.ts"

// This is a retrospective model. Both predictors are measured during a shift.
class Traffic extends Stats.Ols("side-b/Traffic", {
  version: 1,
  requires: { visitors: Schema.Number, plays: Schema.Number },
  trainOnly: { booth: Schema.Number },
  response: $ => $.booth,
  predictors: $ => ({ visitors: $.visitors, plays: $.plays }),
  covariance: "HC3",
}) {}

export const traffic = Effect.gen(function*() {
  const fit = yield* Traffic.fit(regular)
  const joint = yield* Stats.wald(fit, [{ weights: { visitors: 1 } }, { weights: { plays: 1 } }])
  const busierShift = yield* Stats.contrast(fit, { weights: { visitors: 10, plays: 3 } })
  return {
    visitors: fit.coefficients.visitors, plays: fit.coefficients.plays,
    joint, busierShift,
  }
})

if (import.meta.main) console.log(await Effect.runPromise(traffic.pipe(Effect.provide(Frame.local))))
