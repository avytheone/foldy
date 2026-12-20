# Stats.contrast

`@foldy/stats` · function

Estimate one linear combination of fitted coefficients and test it against a specified value. For example, weights 1 and −1 compare two slopes in compatible units.

```ts
import { Stats } from "@foldy/stats"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ContrastOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const change: ContrastOptions<"size"> = { weights: { size: 2 } }
const comparison = await Effect.runPromise(Stats.contrast(fit, change))
console.log(JSON.stringify(Number(comparison.estimate.toFixed(2))))
```

Expected output

```json
4
```

## Behavior

Only fitted predictor names are allowed in `weights`. Unspecified weights, the `intercept` weight and `nullValue` default to zero. Use finite numbers and at least one nonzero weight. A nonzero intercept weight requires an intercept in the model.

This Effect needs the fit alone. It inherits the fitted confidence level and defaults to a two-sided test. Invalid weights yield `InvalidArgument`. Correlation between coefficient estimates is included in the standard error.

## TypeScript

```ts
<A extends object, K extends string>(fit: RegressionFit<A, K>, options: ContrastOptions<NoInfer<K>>): Effect.Effect<Coefficient, StatsError, never>
```

### Other import paths

- `import type { contrast } from "@foldy/stats/adapter"` · `typeof contrast`

## See also

- [Forecasting sales](/foldy/docs/regression.md)

- [Read two slopes together](/foldy/docs/examples/stats/traffic.md)

[`ContrastOptions`](/foldy/docs/reference/stats/ContrastOptions.md) · [`Constraint`](/foldy/docs/reference/stats/Constraint.md) · [`Coefficient`](/foldy/docs/reference/stats/Coefficient.md) · [`Stats.wald`](/foldy/docs/reference/stats/Stats.wald.md) · [`RegressionFit`](/foldy/docs/reference/stats/RegressionFit.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L314)
