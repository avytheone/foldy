# RegressionFit

`@foldy/stats` · type

Shared regression report. The row type `A` records the input accepted for feature reuse, `K` the names of fitted predictors. `intercept` is null when the intercept is disabled. `dfResidual` counts complete rows minus fitted coefficients.

```ts
import type { RegressionFit } from "@foldy/stats"
```

## TypeScript

```ts
interface RegressionFit<in out A extends object, K extends string> extends SampleSize {
    readonly family: Family;
    readonly coefficients: Readonly<Record<K, Coefficient>>;
    readonly intercept: Coefficient | null;
    readonly dfResidual: number;
    readonly logLikelihood: number | null;
    readonly aic: number | null;
    readonly bic: number | null;
    readonly [modelInput]?: (row: A) => A;
    readonly [model]: Parameters<K>;
}
```

```ts
n: number
dropped: number
```

- [`RegressionFit.n`](/foldy/docs/reference/stats/RegressionFit/#member-n) — Number of rows retained for this calculation.
- [`RegressionFit.dropped`](/foldy/docs/reference/stats/RegressionFit/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`RegressionFit.family`](/foldy/docs/reference/stats/RegressionFit/#member-family) — Response model. Gaussian uses the identity link, binomial the logit, and Poisson the log link.
- [`RegressionFit.coefficients`](/foldy/docs/reference/stats/RegressionFit/#member-coefficients) — One `Coefficient` per predictor name in the declaration, on the linear predictor scale. Read the constant term separately.
- [`RegressionFit.intercept`](/foldy/docs/reference/stats/RegressionFit/#member-intercept) — Fitted constant term or `null` when the formula fixes it at zero. A fixed exposure offset can still contribute.
- [`RegressionFit.dfResidual`](/foldy/docs/reference/stats/RegressionFit/#member-dfResidual) — Retained observations minus the number of fitted coefficients, including the intercept when estimated.
- [`RegressionFit.logLikelihood`](/foldy/docs/reference/stats/RegressionFit/#member-logLikelihood) — Total log likelihood. A Gaussian fit with zero residual sum of squares returns `null`.
- [`RegressionFit.aic`](/foldy/docs/reference/stats/RegressionFit/#member-aic) — `2k − 2 log L`. Foldy counts the k fitted coefficients, including a fitted intercept. Undefined likelihood gives `null`.
- [`RegressionFit.bic`](/foldy/docs/reference/stats/RegressionFit/#member-bic) — `k log n − 2 log L`, or `null` without a finite likelihood. Compare only fits to the same observations and response.

### Supporting types

```ts
type Family = "gaussian" | "binomial" | "poisson";
```

```ts
interface Parameters<K extends string> extends Layout<K> {
    readonly beta: readonly number[];
    readonly covariance: Columns;
    readonly unit: number;
    readonly residualVariance: number | null;
    readonly squares: {
        readonly residual: number;
        readonly total: number;
    } | null;
}
```

```ts
type Layout<K extends string> = Pick<Design<K>, "features" | "expressions" | "exposureExpression" | "intercept" | "confidence">;
```

```ts
interface Design<K extends string> extends SampleSize {
    readonly x: number[][];
    readonly y: number[];
    readonly keys: readonly Category[] | undefined;
    readonly features: readonly Feature<K>[];
    readonly intercept: boolean;
    readonly expressions: ScopedColumns<number | null | undefined, K>;
    readonly exposureExpression: Frame.Expr<number | null | undefined> | undefined;
    readonly exposure: readonly number[] | undefined;
    readonly confidence: number;
}
```

```ts
interface Feature<K extends string> {
    readonly name: K;
    readonly unit: number;
    readonly origin: number;
    readonly offset: number;
    readonly scale: number;
}
```

```ts
type Columns = readonly (readonly number[])[];
```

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

## Behavior

Keep the original fitted value for inference or scoring. Copying the visible coefficient table loses the stored expressions and covariance. For round trips use a declared model’s `Fitted` codec.

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`OlsFit`](/foldy/docs/reference/stats/OlsFit.md) · [`GlmFit`](/foldy/docs/reference/stats/GlmFit.md) · [`Coefficient`](/foldy/docs/reference/stats/Coefficient.md) · [`Stats.predict`](/foldy/docs/reference/stats/Stats.predict.md) · [`SampleSize`](/foldy/docs/reference/stats/SampleSize.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`ScopedColumns`](/foldy/docs/reference/frame/adapter/ScopedColumns.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L76)
