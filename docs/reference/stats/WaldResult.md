# WaldResult

`@foldy/stats` · type

`df` counts the restrictions. OLS reports an F statistic with residual degrees of freedom in the denominator. A GLM reports a chi-square statistic and null `dfResidual`.

```ts
import type { WaldResult } from "@foldy/stats"
```

## TypeScript

```ts
interface WaldResult {
    readonly reference: "F" | "chi-square";
    readonly statistic: number;
    readonly df: number;
    readonly dfResidual: number | null;
    readonly pValue: number;
}
```

- [`WaldResult.pValue`](/foldy/docs/reference/stats/WaldResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`WaldResult.df`](/foldy/docs/reference/stats/WaldResult/#member-df) — Number of independent restrictions in the joint test.
- [`WaldResult.dfResidual`](/foldy/docs/reference/stats/WaldResult/#member-dfResidual) — Denominator degrees of freedom for F. `null` for the chi-square reference.
- [`WaldResult.reference`](/foldy/docs/reference/stats/WaldResult/#member-reference) — An F reference for the Gaussian fit and chi-square for a generalized linear fit.
- [`WaldResult.statistic`](/foldy/docs/reference/stats/WaldResult/#member-statistic) — Squared discrepancy of the constraints from their target using their joint covariance. With the F reference it is divided by `df`.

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

## See also

- [Forecasting sales](/foldy/docs/regression.md)

[`Stats.wald`](/foldy/docs/reference/stats/Stats.wald.md) · [`Constraint`](/foldy/docs/reference/stats/Constraint.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/wald.ts#L7)
