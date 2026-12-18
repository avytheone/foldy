# Read two slopes together

Plays and foot traffic move together. Jointly the slopes carry information, yet each separate HC3 interval includes zero.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/traffic.ts
```

When copying this program, include these files in the same folder.

- [pilot.ts](/foldy/docs/examples/stats/pilot.md)

[stats/examples/traffic.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/traffic.ts)

```ts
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
```

A coefficient tells you how a prediction changes for one extra unit of an input. A contrast combines coefficients to answer a particular question. A joint test checks several conditions at once. Set the units and choose your question first.

[Forecasting sales](/foldy/docs/regression.md)

## API in this code

[`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`Stats.wald`](/foldy/docs/reference/stats/Stats.wald.md) · [`Stats.contrast`](/foldy/docs/reference/stats/Stats.contrast.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
