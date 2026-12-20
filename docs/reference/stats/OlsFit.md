# OlsFit

`@foldy/stats` · type

The Gaussian fit includes residual error and goodness-of-fit measures. `rSquared` and its adjusted form are null when total variation is zero.

```ts
import type { OlsFit } from "@foldy/stats"
```

## TypeScript

```ts
interface OlsFit<in out A extends object, K extends string> extends RegressionFit<A, K> {
    readonly family: "gaussian";
    readonly covariance: "classical" | "HC3";
    readonly residualStdError: number;
    readonly residualSumSquares: number;
    readonly rSquared: number | null;
    readonly adjustedRSquared: number | null;
    readonly fStatistic: number | null;
    readonly fPValue: number | null;
}
```

```ts
coefficients: Readonly<Record<K, Coefficient>>
intercept: Coefficient | null
dfResidual: number
logLikelihood: number | null
aic: number | null
bic: number | null
n: number
dropped: number
```

- [`OlsFit.n`](/foldy/docs/reference/stats/OlsFit/#member-n) — Number of rows retained for this calculation.
- [`OlsFit.dropped`](/foldy/docs/reference/stats/OlsFit/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`OlsFit.family`](/foldy/docs/reference/stats/OlsFit/#member-family) — Gaussian model. Coefficients measure changes in response units.
- [`OlsFit.coefficients`](/foldy/docs/reference/stats/OlsFit/#member-coefficients) — One `Coefficient` per predictor name in the declaration, on the linear predictor scale. Read the constant term separately.
- [`OlsFit.intercept`](/foldy/docs/reference/stats/OlsFit/#member-intercept) — Fitted constant term or `null` when the formula fixes it at zero. A fixed exposure offset can still contribute.
- [`OlsFit.dfResidual`](/foldy/docs/reference/stats/OlsFit/#member-dfResidual) — Retained observations minus the number of fitted coefficients, including the intercept when estimated.
- [`OlsFit.logLikelihood`](/foldy/docs/reference/stats/OlsFit/#member-logLikelihood) — Total log likelihood. A Gaussian fit with zero residual sum of squares returns `null`.
- [`OlsFit.aic`](/foldy/docs/reference/stats/OlsFit/#member-aic) — `2k − 2 log L`. Foldy counts the k fitted coefficients, including a fitted intercept. Undefined likelihood gives `null`.
- [`OlsFit.bic`](/foldy/docs/reference/stats/OlsFit/#member-bic) — `k log n − 2 log L`, or `null` without a finite likelihood. Compare only fits to the same observations and response.
- [`OlsFit.covariance`](/foldy/docs/reference/stats/OlsFit/#member-covariance) — Method used for coefficient uncertainties. HC3 allows nonconstant error variance and gives high-leverage observations more weight in the covariance estimate.
- [`OlsFit.residualSumSquares`](/foldy/docs/reference/stats/OlsFit/#member-residualSumSquares) — Sum of squared training residuals in squared response units. Tiny rounding noise on an exact fit can be set to zero.
- [`OlsFit.residualStdError`](/foldy/docs/reference/stats/OlsFit/#member-residualStdError) — Square root of `residualSumSquares / dfResidual`. Describes residual spread on training data.
- [`OlsFit.rSquared`](/foldy/docs/reference/stats/OlsFit/#member-rSquared) — One minus the residual share of the total sum of squares. The baseline is the sample mean with an intercept and zero without one. A zero total gives `null`.
- [`OlsFit.adjustedRSquared`](/foldy/docs/reference/stats/OlsFit/#member-adjustedRSquared) — R² adjusted for the degrees of freedom used by the model. Can be negative. `null` when R² is undefined.
- [`OlsFit.fStatistic`](/foldy/docs/reference/stats/OlsFit/#member-fStatistic) — Overall classical F test of the slopes jointly equal to zero. `null` with HC3 or zero residual variance.
- [`OlsFit.fPValue`](/foldy/docs/reference/stats/OlsFit/#member-fPValue) — Upper-tail probability for the overall F statistic. `null` when `fStatistic` is unavailable.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type OlsFit, type OlsOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: OlsOptions<Row, "size"> = { response: $ => $.y, predictors: $ => ({ size: $.x }) }
const read = data.pipe(
  Stats.ols(options),
  Effect.provide(Frame.local),
)
const result: OlsFit<Row, "size"> = await Effect.runPromise(read)
console.log(JSON.stringify(Number(result.coefficients.size.estimate.toFixed(2))))
```

Expected output

```json
2
```

## Behavior

With zero residual variance the likelihood, information criteria and F test are null. The classical F test is also absent under HC3. Use `Stats.wald` for joint restrictions with the fitted covariance.

## See also

- [Forecasting sales](/foldy/docs/regression.md)

[`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`RegressionFit`](/foldy/docs/reference/stats/RegressionFit.md) · [`Stats.contrast`](/foldy/docs/reference/stats/Stats.contrast.md) · [`Stats.estimate`](/foldy/docs/reference/stats/Stats.estimate.md) · [`Coefficient`](/foldy/docs/reference/stats/Coefficient.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L88)
