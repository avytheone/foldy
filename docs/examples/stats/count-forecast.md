# Revisit the order quantity

For 30 visitors, the fitted Poisson mean is about eight. At that rate the order rises from nine to twelve copies to cover 90% of shifts.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/count-forecast.ts
```

When copying this program, include these files in the same folder.

- [pilot.ts](/foldy/docs/examples/stats/pilot.md)
- [stock-risk.ts](/foldy/docs/examples/stats/stock-risk.md)

[stats/examples/count-forecast.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/count-forecast.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { regular } from "./pilot.ts"
import { risk } from "./stock-risk.ts"

// All shifts have equal duration. The fitted rate is an expected count per shift.
class Orders extends Stats.Glm("side-b/Orders", {
  version: 1,
  requires: { visitors: Schema.Number },
  trainOnly: { booth: Schema.Number },
  family: "poisson",
  response: $ => $.booth,
  predictors: $ => ({ visitors: $.visitors }),
}) {}

export const orders = Orders.fit(regular)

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
```

When the outcome is a count, Poisson regression estimates how many events to expect under given conditions. Keep counts, including zeros, alongside those conditions. For a yes-or-no outcome on a single attempt, use a probability model instead.

[Counts and probabilities](/foldy/docs/generalized-models.md)

## API in this code

[`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
