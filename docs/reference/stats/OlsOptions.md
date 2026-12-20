# OlsOptions

`@foldy/stats` · type

Choose a numeric response and a record of predictors. Use the same feature units when interpreting coefficients and scoring new rows.

```ts
import type { OlsOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface OlsOptions<A extends object, K extends string> extends ModelOptions<A, K> {
    readonly response: Selector<A, number>;
    readonly covariance?: "classical" | "HC3";
}
```

```ts
predictors: NumericColumns<A, K>
intercept?: boolean
confidence?: number
missing?: "fail" | "drop"
maxRows?: number
```

- [`OlsOptions.missing`](/foldy/docs/reference/stats/OlsOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`OlsOptions.maxRows`](/foldy/docs/reference/stats/OlsOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.
- [`OlsOptions.predictors`](/foldy/docs/reference/stats/OlsOptions/#member-predictors) — Give each numeric predictor a name. Reuse the same names at prediction time.
- [`OlsOptions.intercept`](/foldy/docs/reference/stats/OlsOptions/#member-intercept) — Set `false` to fix the intercept at zero. With all predictors at zero, OLS then predicts 0, logistic regression predicts a probability of 0.5 and Poisson regression predicts a count equal to the exposure (1 if omitted). Default `true`.
- [`OlsOptions.confidence`](/foldy/docs/reference/stats/OlsOptions/#member-confidence) — Confidence level strictly between 0 and 1. Default `0.95`.
- [`OlsOptions.response`](/foldy/docs/reference/stats/OlsOptions/#member-response) — The numeric outcome measured for each training row.
- [`OlsOptions.covariance`](/foldy/docs/reference/stats/OlsOptions/#member-covariance) — Use `HC3` for a heteroskedasticity-consistent covariance estimate. This changes standard errors, leaving fitted coefficients intact. Default `"classical"`.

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

Supply at least one named predictor and a response. The intercept defaults to true and confidence to 0.95. Fit more complete rows than coefficients, including the intercept. Redundant predictors give `SingularDesign`. A smaller sample gives `InsufficientData`.

`covariance` defaults to `"classical"`. Use `"HC3"` for standard errors robust to unequal residual variance. It keeps point estimates but changes inference. An observation with leverage near 1 can make HC3 undefined.

## See also

- [Forecasting sales](/foldy/docs/regression.md)

[`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`ModelOptions`](/foldy/docs/reference/stats/adapter/ModelOptions.md) · [`OlsFields`](/foldy/docs/reference/stats/adapter/OlsFields.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L14)
