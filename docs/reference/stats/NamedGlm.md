# NamedGlm

`@foldy/stats` · type

A fitted GLM with declaration identity and a bound `predict`. Predictions are probabilities or expected counts on the response scale.

```ts
import type { NamedGlm } from "@foldy/stats"
```

## TypeScript

```ts
type NamedGlm<I extends string, V extends number, X extends object, K extends string, N extends string, F extends GlmFamily> = GlmFit<X, K, F> & Named<I, V> & {
    readonly predict: Apply<X, N>;
};
```

```ts
family: F
hasExposure: boolean
iterations: number
deviance: number
nullDeviance: number
pearsonChiSquare: number
logLikelihood: number
aic: number
bic: number
coefficients: Readonly<Record<K, Coefficient>>
intercept: Coefficient | null
dfResidual: number
n: number
dropped: number
```

- [`NamedGlm.n`](/foldy/docs/reference/stats/NamedGlm/#member-n) — Number of rows retained for this calculation.
- [`NamedGlm.dropped`](/foldy/docs/reference/stats/NamedGlm/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`NamedGlm.family`](/foldy/docs/reference/stats/NamedGlm/#member-family) — Binomial models predict probabilities, Poisson models predict expected counts.
- [`NamedGlm.coefficients`](/foldy/docs/reference/stats/NamedGlm/#member-coefficients) — One `Coefficient` per predictor name in the declaration, on the linear predictor scale. Read the constant term separately.
- [`NamedGlm.intercept`](/foldy/docs/reference/stats/NamedGlm/#member-intercept) — Fitted constant term or `null` when the formula fixes it at zero. A fixed exposure offset can still contribute.
- [`NamedGlm.dfResidual`](/foldy/docs/reference/stats/NamedGlm/#member-dfResidual) — Retained observations minus the number of fitted coefficients, including the intercept when estimated.
- [`NamedGlm.logLikelihood`](/foldy/docs/reference/stats/NamedGlm/#member-logLikelihood) — Total log likelihood at the fitted parameters. Compare fits on the same observations, response scale and likelihood basis.
- [`NamedGlm.aic`](/foldy/docs/reference/stats/NamedGlm/#member-aic) — Akaike criterion, `2k − 2 log L` for k parameters. Lower is preferred among comparable fits.
- [`NamedGlm.bic`](/foldy/docs/reference/stats/NamedGlm/#member-bic) — Bayesian information criterion, `k log n − 2 log L`. Its penalty per parameter increases with sample size.
- [`NamedGlm.hasExposure`](/foldy/docs/reference/stats/NamedGlm/#member-hasExposure) — Whether fitting used an exposure offset. When comparing predicted counts, supply exposures in the same units.
- [`NamedGlm.iterations`](/foldy/docs/reference/stats/NamedGlm/#member-iterations) — Number of iteratively reweighted least-squares steps until convergence. Failure to converge is a `StatsError`.
- [`NamedGlm.deviance`](/foldy/docs/reference/stats/NamedGlm/#member-deviance) — Twice the log-likelihood gap to a model fitting each observed response exactly.
- [`NamedGlm.nullDeviance`](/foldy/docs/reference/stats/NamedGlm/#member-nullDeviance) — Deviance of the common-mean or common-rate baseline. A Poisson exposure is retained in this comparison.
- [`NamedGlm.pearsonChiSquare`](/foldy/docs/reference/stats/NamedGlm/#member-pearsonChiSquare) — Sum of squared Pearson residuals. For counts, a large ratio to `dfResidual` is a reason to investigate extra variation.
- [`NamedGlm.predict`](/foldy/docs/reference/stats/NamedGlm/#member-predict) — Build a lazy frame of response-scale means. A logit link produces a probability. A Poisson model with exposure requires the exposure at prediction time too.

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
import type { GlmModel, NamedGlm } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type X = { readonly x: number }
type Y = { readonly y: number }
const visits: GlmModel<"lab/Visits", 1, X, Y, "size", "n", "poisson"> =
  Stats.Glm("lab/Visits", {
    version: 1, family: "poisson", as: "n",
    requires: { x: Schema.Number }, trainOnly: { y: Schema.Number },
    predictors: $ => ({ size: $.x }), response: $ => $.y,
  })
const read = visits.fit(data).pipe(Effect.provide(Frame.local))
const model: NamedGlm<"lab/Visits", 1, X, "size", "n", "poisson"> =
  await Effect.runPromise(read)
const next = Frame.fromRows([{ x: 2 }])
const explicit = model.predict(next)
const current = await Effect.runPromise(visits.predict(next).pipe(
  Effect.provideService(visits.Current, model),
))
const score = Frame.collect(explicit).pipe(Effect.provide(Frame.local))
const other = Frame.collect(current).pipe(Effect.provide(Frame.local))
const [a, b] = await Effect.runPromise(Effect.all([score, other]))
console.log(JSON.stringify([model.family, model.n, a[0]!.n === b[0]!.n]))
```

Expected output

```json
["poisson",4,true]
```

## Behavior

The fitted value’s `model.predict(data)` produces a lazy frame with a new column (`as` defaults to `"prediction"`). Calling `Model.predict(data)` on the class returns an Effect that reads `Model.Current` to choose the fit. Neither call fetches rows.

Scoring preserves input rows and their errors and services. Empty input yields no rows. At execution every used feature and output must be finite. Missing values can give `Frame.DataViolation`. Choose fresh output names to avoid `Frame.InvalidPlan` or a runtime collision. Check the actual source and expressions with `Frame.check` before using Polars.

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`Stats.Glm`](/foldy/docs/reference/stats/Stats.Glm-model.md) · [`GlmFit`](/foldy/docs/reference/stats/GlmFit.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`GlmFamily`](/foldy/docs/reference/stats/GlmFamily.md) · [`Identity`](/foldy/docs/reference/stats/adapter/Identity.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Fresh`](/foldy/docs/reference/stats/adapter/Fresh.md) · [`Scored`](/foldy/docs/reference/stats/Scored.md) · [`Coefficient`](/foldy/docs/reference/stats/Coefficient.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/models.ts#L105)
