# ContrastOptions

`@foldy/stats` · type

Specify a coefficient combination, reference value and optional direction or confidence level. The estimate stays in coefficient units even for a GLM.

```ts
import type { ContrastOptions } from "@foldy/stats"
```

## TypeScript

```ts
type ContrastOptions<K extends string> = Constraint<K> & ConfidenceOptions;
```

```ts
weights: Readonly<Partial<Record<K, number>>>
intercept?: number
nullValue?: number
confidence?: number
alternative?: Alternative
```

- [`ContrastOptions.weights`](/foldy/docs/reference/stats/ContrastOptions/#member-weights) — Multiply the named coefficients by these weights and add the products. An omitted term gets zero weight.
- [`ContrastOptions.intercept`](/foldy/docs/reference/stats/ContrastOptions/#member-intercept) — Weight on the fitted constant term. Default `0`.
- [`ContrastOptions.nullValue`](/foldy/docs/reference/stats/ContrastOptions/#member-nullValue) — Hypothesized value in the units of the estimate. Default `0`.
- [`ContrastOptions.confidence`](/foldy/docs/reference/stats/ContrastOptions/#member-confidence) — Omit to inherit the fit’s confidence level. An override must lie strictly between 0 and 1.
- [`ContrastOptions.alternative`](/foldy/docs/reference/stats/ContrastOptions/#member-alternative) — Choose `less` or `greater` for a prespecified directional test. Choose the direction before reading the outcomes. Default `"two-sided"`.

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

## See also

- [Forecasting sales](/foldy/docs/regression.md)

[`Stats.contrast`](/foldy/docs/reference/stats/Stats.contrast.md) · [`Constraint`](/foldy/docs/reference/stats/Constraint.md) · [`ConfidenceOptions`](/foldy/docs/reference/stats/ConfidenceOptions.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L296)
