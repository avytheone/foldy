# Stats.wald

`@foldy/stats` · function

Test one or more linear restrictions jointly, using the covariance stored in the regression fit. Supply a nonempty array of independent constraints.

```ts
import { Stats } from "@foldy/stats"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Constraint, type WaldResult } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const constraints: [Constraint<"size">, Constraint<"size">] = [
  { weights: { size: 1 } }, { intercept: 1, weights: {} },
]
const joint: WaldResult = await Effect.runPromise(Stats.wald(fit, constraints))
console.log(JSON.stringify([joint.reference, joint.df, joint.dfResidual]))
```

Expected output

```json
["F",2,2]
```

## Behavior

Only fitted predictor names are allowed in `weights`. Unspecified weights, the `intercept` weight and `nullValue` default to zero. Use finite numbers and at least one nonzero weight. A nonzero intercept weight requires an intercept in the model.

No executor is required. Empty constraints yield `InvalidArgument`. Dependent restrictions, more restrictions than coefficients or zero variance can give `SingularDesign`.

## TypeScript

```ts
<A extends object, K extends string>(fit: RegressionFit<A, K>, constraints: readonly Constraint<NoInfer<K>>[]): Effect<WaldResult, StatsError, never>
```

### Other import paths

- `import type { wald } from "@foldy/stats/adapter"` · `typeof wald`

## See also

- [Forecasting sales](/foldy/docs/regression.md)

- [Read two slopes together](/foldy/docs/examples/stats/traffic.md)

[`WaldResult`](/foldy/docs/reference/stats/WaldResult.md) · [`Constraint`](/foldy/docs/reference/stats/Constraint.md) · [`Stats.contrast`](/foldy/docs/reference/stats/Stats.contrast.md) · [`RegressionFit`](/foldy/docs/reference/stats/RegressionFit.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/wald.ts#L18)
