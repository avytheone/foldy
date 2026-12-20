# Coefficient

`@foldy/stats` · type

Estimate and standard error on the linear predictor scale. OLS uses t inference and GLMs an asymptotic normal reference. A zero standard error leaves `statistic` and `pValue` null. For a fitted coefficient the reference value is zero.

```ts
import type { Coefficient } from "@foldy/stats"
```

## TypeScript

```ts
interface Coefficient {
    readonly estimate: number;
    readonly standardError: number;
    readonly statistic: number | null;
    readonly pValue: number | null;
    readonly confidenceInterval: ConfidenceInterval;
}
```

- [`Coefficient.estimate`](/foldy/docs/reference/stats/Coefficient/#member-estimate) — Coefficient or linear contrast on the link scale. For a log link, exponentiating a slope gives a multiplicative factor per unit at fixed exposure and other predictors.
- [`Coefficient.standardError`](/foldy/docs/reference/stats/Coefficient/#member-standardError) — Uncertainty of this estimate from the fitted covariance. A contrast uses the covariances between coefficients too.
- [`Coefficient.statistic`](/foldy/docs/reference/stats/Coefficient/#member-statistic) — Distance to the null value in standard errors. `null` for zero standard error.
- [`Coefficient.pValue`](/foldy/docs/reference/stats/Coefficient/#member-pValue) — Uses a t reference for Gaussian fits and a normal reference for GLMs. `null` if the statistic is unavailable.
- [`Coefficient.confidenceInterval`](/foldy/docs/reference/stats/Coefficient/#member-confidenceInterval) — Limits for the coefficient or contrast. They remain on the same scale as `estimate`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type RegressionFit, type Coefficient } from "@foldy/stats"
import type { ModelOptions } from "@foldy/stats/adapter"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const common: ModelOptions<Row, "size"> = { predictors: $ => ({ size: $.x }) }
const slope = (fit: RegressionFit<Row, "size">): Coefficient =>
  fit.coefficients.size

const read = Effect.gen(function* () {
  const fit = yield* Stats.ols(data, { ...common, response: $ => $.y })
  const count = yield* Stats.glm(data, {
    ...common, family: "poisson", response: $ => $.y,
  })
  return [fit, count].map(model => slope(model).estimate.toFixed(2))
})
console.log(JSON.stringify(await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))))
```

Expected output

```json
["2.00","0.38"]
```

## See also

- [Forecasting sales](/foldy/docs/regression.md)

[`Stats.contrast`](/foldy/docs/reference/stats/Stats.contrast.md) · [`RegressionFit`](/foldy/docs/reference/stats/RegressionFit.md) · [`ConfidenceInterval`](/foldy/docs/reference/stats/ConfidenceInterval.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L55)
