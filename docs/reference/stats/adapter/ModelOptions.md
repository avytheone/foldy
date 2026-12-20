# ModelOptions

`@foldy/stats/adapter` · type

Shared regression settings. `predictors` supplies named numeric expressions. Include an intercept by default and use 0.95 confidence unless overridden. Missing-row and input limits come from `SampleOptions`.

```ts
import type { ModelOptions } from "@foldy/stats/adapter"
```

## TypeScript

```ts
interface ModelOptions<A extends object, K extends string> extends SampleOptions {
    readonly predictors: NumericColumns<A, K>;
    readonly intercept?: boolean;
    readonly confidence?: number;
}
```

```ts
missing?: "fail" | "drop"
maxRows?: number
```

- [`ModelOptions.missing`](/foldy/docs/reference/stats/adapter/ModelOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`ModelOptions.maxRows`](/foldy/docs/reference/stats/adapter/ModelOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.
- [`ModelOptions.predictors`](/foldy/docs/reference/stats/adapter/ModelOptions/#member-predictors) — Give each numeric predictor a name. Reuse the same names at prediction time.
- [`ModelOptions.intercept`](/foldy/docs/reference/stats/adapter/ModelOptions/#member-intercept) — Set `false` to fix the intercept at zero. With all predictors at zero, OLS then predicts 0, logistic regression predicts a probability of 0.5 and Poisson regression predicts a count equal to the exposure (1 if omitted). Default `true`.
- [`ModelOptions.confidence`](/foldy/docs/reference/stats/adapter/ModelOptions/#member-confidence) — Confidence level strictly between 0 and 1. Default `0.95`.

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

[`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`Stats.glm`](/foldy/docs/reference/stats/Stats.glm.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/design.ts#L11)
