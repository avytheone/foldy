import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { regular } from "./pilot.ts"
import { risk } from "./stock-risk.ts"

// All shifts have equal duration. The fitted rate is an expected count per shift.
export const orders = regular.pipe(Stats.glm({
  family: "poisson", response: $ => $.booth, predictors: $ => ({ visitors: $.visitors }),
}))

if (import.meta.main) {
  const report = Effect.gen(function*() {
    const baseline = yield* Stats.fitDistribution(regular, { family: "poisson", value: $ => $.booth })
    const fit = yield* orders
    const expected = yield* Stats.estimate(fit, { predictors: { visitors: 30 } })
    return {
      expected: expected.estimate, meanInterval: expected.confidenceInterval,
      deviance: fit.deviance, df: fit.dfResidual,
      fixedRate: yield* risk(6, 8),
      pooledRate: yield* risk(baseline.parameters.rate, 8),
      fittedRate: yield* risk(expected.estimate, 8),
    }
  })
  console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
}
