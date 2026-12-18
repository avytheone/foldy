import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { pilot, shifts } from "../../../stats/examples/pilot.ts"

// Refitting lets the reader compare the leave-one-out prediction against the
// PRESS residual in the full model. Neither line is estimated in the browser.
const experiment = Effect.gen(function* () {
  const { fit, diagnostics } = yield* Stats.olsInfluence(pilot, {
    key: $ => $.week, response: $ => $.booth,
    predictors: $ => ({ visitors: $.visitors }),
  })
  const all = yield* Frame.collect(diagnostics)
  const line = (model: typeof fit) => ({
    slope: model.coefficients.visitors.estimate, intercept: model.intercept!.estimate,
  })
  const cases = yield* Effect.forEach(shifts, item => Effect.gen(function* () {
    const input = pilot.pipe(Frame.where($ => $.week.eq(item.week).eq(false)))
    const reduced = yield* Stats.ols(input, {
      response: $ => $.booth,
      predictors: $ => ({ visitors: $.visitors }),
    })
    const study = all.find(row => row.key === item.week)!
    const refit = line(reduced)
    return {
      week: item.week, visitors: item.visitors, sales: item.booth,
      refit, predicted: refit.intercept + item.visitors * refit.slope,
      diagnostic: study,
    }
  }))
  return { full: line(fit), cases }
})
export const influence = await Effect.runPromise(experiment.pipe(Effect.provide(Frame.local)))
