# Invite a visitor to listen

Six of eight invited visitors bought a record, compared with one of five others. The estimated odds ratio is 12. Fisher’s exact p-value is about 0.103.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/invitations.ts
```

[stats/examples/invitations.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/invitations.ts)

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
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
  predictors: $ => ({ invitation: Frame.ifElse($.invited, 1, 0) }),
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
```

A proportion answers “how many out of how many?” To compare two success rates, keep the successes and failures for each group. A bigger count can come from more attempts, and a high rate based on very few attempts can change quickly.

[Invitations and purchases](/foldy/docs/proportions.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.chiSquareTest`](/foldy/docs/reference/stats/Stats.chiSquareTest.md) · [`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
