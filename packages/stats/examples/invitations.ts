import { Effect, Schema } from "effect"
import { Expr, Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// In a separate trial 8 of 13 visitors received a randomly assigned booth invitation.
// Six invited visitors and one of the five others bought a record.
export const invitations = Frame.fromRows(Array.from({ length: 13 }, (_, i) => ({
  invited: i < 8, bought: i < 6 || i === 8,
})))

export class Purchase extends Stats.Glm("side-b/Purchase", {
  version: 1,
  requires: { invited: Schema.Boolean },
  trainOnly: { bought: Schema.Boolean },
  family: "binomial",
  as: "probability",
  response: $ => $.bought,
  predictors: $ => ({ invitation: Expr.ifElse($.invited, 1, 0) }),
}) {}

export const trial = Frame.withMaterialized(invitations, data => Effect.gen(function*() {
  const table = yield* Stats.chiSquareTest(data, { row: $ => $.invited, column: $ => $.bought })
  const exact = yield* Stats.fisherExact(data, { group: $ => $.invited, success: $ => $.bought })
  const fit = yield* Purchase.fit(data)
  const invited = yield* Stats.estimate(fit, { predictors: { invitation: 1 } })
  const others = yield* Stats.estimate(fit, { predictors: { invitation: 0 } })
  return {
    counts: exact.observed, smallestExpected: table.minExpected, exactP: exact.pValue,
    oddsRatio: exact.oddsRatio, fittedOddsRatio: Math.exp(fit.coefficients.invitation.estimate),
    withInvitation: invited.estimate, withoutInvitation: others.estimate,
  }
}))

if (import.meta.main) console.log(await Effect.runPromise(trial.pipe(Effect.provide(Frame.local))))
