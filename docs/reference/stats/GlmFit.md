# GlmFit

`@foldy/stats` · type

Read `iterations` for solver work, `deviance` and `nullDeviance` for comparison to a baseline, and `hasExposure` before scoring counts. Coefficients are on a link scale. Use `Stats.estimate` for a probability or expected count.

```ts
import type { GlmFit } from "@foldy/stats"
```

## TypeScript

```ts
interface GlmFit<in out A extends object, K extends string, F extends GlmFamily = GlmFamily> extends RegressionFit<A, K> {
    readonly family: F;
    readonly hasExposure: boolean;
    readonly iterations: number;
    readonly deviance: number;
    readonly nullDeviance: number;
    readonly pearsonChiSquare: number;
    readonly logLikelihood: number;
    readonly aic: number;
    readonly bic: number;
}
```

```ts
coefficients: Readonly<Record<K, Coefficient>>
intercept: Coefficient | null
dfResidual: number
n: number
dropped: number
```

- [`GlmFit.n`](/foldy/docs/reference/stats/GlmFit/#member-n) — Number of rows retained for this calculation.
- [`GlmFit.dropped`](/foldy/docs/reference/stats/GlmFit/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`GlmFit.family`](/foldy/docs/reference/stats/GlmFit/#member-family) — Binomial models predict probabilities, Poisson models predict expected counts.
- [`GlmFit.coefficients`](/foldy/docs/reference/stats/GlmFit/#member-coefficients) — One `Coefficient` per predictor name in the declaration, on the linear predictor scale. Read the constant term separately.
- [`GlmFit.intercept`](/foldy/docs/reference/stats/GlmFit/#member-intercept) — Fitted constant term or `null` when the formula fixes it at zero. A fixed exposure offset can still contribute.
- [`GlmFit.dfResidual`](/foldy/docs/reference/stats/GlmFit/#member-dfResidual) — Retained observations minus the number of fitted coefficients, including the intercept when estimated.
- [`GlmFit.logLikelihood`](/foldy/docs/reference/stats/GlmFit/#member-logLikelihood) — Total log likelihood at the fitted parameters. Compare fits on the same observations, response scale and likelihood basis.
- [`GlmFit.aic`](/foldy/docs/reference/stats/GlmFit/#member-aic) — Akaike criterion, `2k − 2 log L` for k parameters. Lower is preferred among comparable fits.
- [`GlmFit.bic`](/foldy/docs/reference/stats/GlmFit/#member-bic) — Bayesian information criterion, `k log n − 2 log L`. Its penalty per parameter increases with sample size.
- [`GlmFit.hasExposure`](/foldy/docs/reference/stats/GlmFit/#member-hasExposure) — Whether fitting used an exposure offset. When comparing predicted counts, supply exposures in the same units.
- [`GlmFit.iterations`](/foldy/docs/reference/stats/GlmFit/#member-iterations) — Number of iteratively reweighted least-squares steps until convergence. Failure to converge is a `StatsError`.
- [`GlmFit.deviance`](/foldy/docs/reference/stats/GlmFit/#member-deviance) — Twice the log-likelihood gap to a model fitting each observed response exactly.
- [`GlmFit.nullDeviance`](/foldy/docs/reference/stats/GlmFit/#member-nullDeviance) — Deviance of the common-mean or common-rate baseline. A Poisson exposure is retained in this comparison.
- [`GlmFit.pearsonChiSquare`](/foldy/docs/reference/stats/GlmFit/#member-pearsonChiSquare) — Sum of squared Pearson residuals. For counts, a large ratio to `dfResidual` is a reason to investigate extra variation.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type GlmFit, type GlmOptions, type GlmFamily } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const family = "poisson" satisfies GlmFamily
const options: GlmOptions<Row, "size", typeof family> = {
  family, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.glm(options),
  Effect.provide(Frame.local),
)
const result: GlmFit<Row, "size", typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify([result.family, result.n, result.hasExposure]))
```

Expected output

```json
["poisson",4,false]
```

## See also

- [Counts and probabilities](/foldy/docs/generalized-models.md)

[`Stats.glm`](/foldy/docs/reference/stats/Stats.glm.md) · [`RegressionFit`](/foldy/docs/reference/stats/RegressionFit.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`GlmFamily`](/foldy/docs/reference/stats/GlmFamily.md) · [`Coefficient`](/foldy/docs/reference/stats/Coefficient.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L100)
