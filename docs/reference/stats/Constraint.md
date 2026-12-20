# Constraint

`@foldy/stats` · type

Only fitted predictor names are allowed in `weights`. Unspecified weights, the `intercept` weight and `nullValue` default to zero. Use finite numbers and at least one nonzero weight. A nonzero intercept weight requires an intercept in the model.

```ts
import type { Constraint } from "@foldy/stats"
```

## TypeScript

```ts
interface Constraint<K extends string> {
    readonly weights: Readonly<Partial<Record<K, number>>>;
    readonly intercept?: number;
    readonly nullValue?: number;
}
```

- [`Constraint.weights`](/foldy/docs/reference/stats/Constraint/#member-weights) — Multiply the named coefficients by these weights and add the products. An omitted term gets zero weight.
- [`Constraint.intercept`](/foldy/docs/reference/stats/Constraint/#member-intercept) — Weight on the fitted constant term. Default `0`.
- [`Constraint.nullValue`](/foldy/docs/reference/stats/Constraint/#member-nullValue) — Hypothesized value in the units of the estimate. Default `0`.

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

[`Stats.wald`](/foldy/docs/reference/stats/Stats.wald.md) · [`Stats.contrast`](/foldy/docs/reference/stats/Stats.contrast.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L290)
