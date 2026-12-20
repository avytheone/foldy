# NamedOls

`@foldy/stats` · type

A fitted OLS value tied to the declaring class. Inspect coefficients directly, encode with the matching codec or call the bound `predict` without a model service.

```ts
import type { NamedOls } from "@foldy/stats"
```

## TypeScript

```ts
type NamedOls<I extends string, V extends number, X extends object, K extends string, N extends string> = OlsFit<X, K> & Named<I, V> & {
    readonly predict: Apply<X, N>;
};
```

```ts
family: "gaussian"
covariance: "classical" | "HC3"
residualStdError: number
residualSumSquares: number
rSquared: number | null
adjustedRSquared: number | null
fStatistic: number | null
fPValue: number | null
coefficients: Readonly<Record<K, Coefficient>>
intercept: Coefficient | null
dfResidual: number
logLikelihood: number | null
aic: number | null
bic: number | null
n: number
dropped: number
```

- [`NamedOls.n`](/foldy/docs/reference/stats/NamedOls/#member-n) — Number of rows retained for this calculation.
- [`NamedOls.dropped`](/foldy/docs/reference/stats/NamedOls/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`NamedOls.family`](/foldy/docs/reference/stats/NamedOls/#member-family) — Gaussian model. Coefficients measure changes in response units.
- [`NamedOls.coefficients`](/foldy/docs/reference/stats/NamedOls/#member-coefficients) — One `Coefficient` per predictor name in the declaration, on the linear predictor scale. Read the constant term separately.
- [`NamedOls.intercept`](/foldy/docs/reference/stats/NamedOls/#member-intercept) — Fitted constant term or `null` when the formula fixes it at zero. A fixed exposure offset can still contribute.
- [`NamedOls.dfResidual`](/foldy/docs/reference/stats/NamedOls/#member-dfResidual) — Retained observations minus the number of fitted coefficients, including the intercept when estimated.
- [`NamedOls.logLikelihood`](/foldy/docs/reference/stats/NamedOls/#member-logLikelihood) — Total log likelihood. A Gaussian fit with zero residual sum of squares returns `null`.
- [`NamedOls.aic`](/foldy/docs/reference/stats/NamedOls/#member-aic) — `2k − 2 log L`. Foldy counts the k fitted coefficients, including a fitted intercept. Undefined likelihood gives `null`.
- [`NamedOls.bic`](/foldy/docs/reference/stats/NamedOls/#member-bic) — `k log n − 2 log L`, or `null` without a finite likelihood. Compare only fits to the same observations and response.
- [`NamedOls.covariance`](/foldy/docs/reference/stats/NamedOls/#member-covariance) — Method used for coefficient uncertainties. HC3 allows nonconstant error variance and gives high-leverage observations more weight in the covariance estimate.
- [`NamedOls.residualSumSquares`](/foldy/docs/reference/stats/NamedOls/#member-residualSumSquares) — Sum of squared training residuals in squared response units. Tiny rounding noise on an exact fit can be set to zero.
- [`NamedOls.residualStdError`](/foldy/docs/reference/stats/NamedOls/#member-residualStdError) — Square root of `residualSumSquares / dfResidual`. Describes residual spread on training data.
- [`NamedOls.rSquared`](/foldy/docs/reference/stats/NamedOls/#member-rSquared) — One minus the residual share of the total sum of squares. The baseline is the sample mean with an intercept and zero without one. A zero total gives `null`.
- [`NamedOls.adjustedRSquared`](/foldy/docs/reference/stats/NamedOls/#member-adjustedRSquared) — R² adjusted for the degrees of freedom used by the model. Can be negative. `null` when R² is undefined.
- [`NamedOls.fStatistic`](/foldy/docs/reference/stats/NamedOls/#member-fStatistic) — Overall classical F test of the slopes jointly equal to zero. `null` with HC3 or zero residual variance.
- [`NamedOls.fPValue`](/foldy/docs/reference/stats/NamedOls/#member-fPValue) — Upper-tail probability for the overall F statistic. `null` when `fStatistic` is unavailable.
- [`NamedOls.predict`](/foldy/docs/reference/stats/NamedOls/#member-predict) — Build a lazy scoring frame using this fit directly. A column named by `as` must be fresh. Invalid numeric bindings can fail at execution with `finite-projection-binding`. [Example](/foldy/docs/reference/stats/Stats.Ols-model.md)

### Supporting types

```ts
type Named<I extends string, V extends number> = {
    readonly [owner]: Identity<I, V>;
};
```

```ts
type Apply<X extends object, N extends string> = <B extends X, E, R>(frame: Input<B, E, R, N>) => Output<B, E, R, N>;
```

```ts
type Input<B extends object, E, R, N extends string> = Frame<B, E, R> & Fresh<B, N>;
```

```ts
type Output<B extends object, E, R, N extends string> = Frame<Scored<B, N>, E, R>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { OlsModel, NamedOls } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
class Cost extends Stats.Ols("lab/Cost", {
  version: 1, requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
  predictors: $ => ({ size: $.x }), response: $ => $.y,
}) {}

type X = { readonly x: number }
type Y = { readonly y: number }
const spec: OlsModel<"lab/Cost", 1, X, Y, "size", "prediction"> = Cost
const read = spec.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedOls<"lab/Cost", 1, X, "size", "prediction"> =
  await Effect.runPromise(read)
console.log(JSON.stringify(model.coefficients.size.estimate.toFixed(2)))
```

Expected output

```json
"2.00"
```

## Behavior

The fitted value’s `model.predict(data)` produces a lazy frame with a new column (`as` defaults to `"prediction"`). Calling `Model.predict(data)` on the class returns an Effect that reads `Model.Current` to choose the fit. Neither call fetches rows.

Scoring preserves input rows and their errors and services. Empty input yields no rows. At execution every used feature and output must be finite. Missing values can give `Frame.DataViolation`. Choose fresh output names to avoid `Frame.InvalidPlan` or a runtime collision. Check the actual source and expressions with `Frame.check` before using Polars.

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`OlsFit`](/foldy/docs/reference/stats/OlsFit.md) · [`Stats.predict`](/foldy/docs/reference/stats/Stats.predict.md) · [`Identity`](/foldy/docs/reference/stats/adapter/Identity.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/docs/reference/stats/Scored.md) · [`Coefficient`](/foldy/docs/reference/stats/Coefficient.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L66)
