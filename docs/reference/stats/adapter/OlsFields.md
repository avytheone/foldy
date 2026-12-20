# OlsFields

`@foldy/stats/adapter` · type

The OLS overload with a response field `V` and a predictor dictionary `P`. Field names constrain training rows. Dictionary keys name the resulting coefficients.

```ts
import type { OlsFields } from "@foldy/stats/adapter"
```

## TypeScript

```ts
type OlsFields<V, P> = Omit<OlsOptions<object, string>, "response" | "predictors"> & {
    readonly response: V;
    readonly predictors: P;
};
```

```ts
maxRows?: number
intercept?: boolean
confidence?: number
missing?: "fail" | "drop"
covariance?: "classical" | "HC3"
```

- [`OlsFields.missing`](/foldy/docs/reference/stats/adapter/OlsFields/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`OlsFields.maxRows`](/foldy/docs/reference/stats/adapter/OlsFields/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.
- [`OlsFields.predictors`](/foldy/docs/reference/stats/adapter/OlsFields/#member-predictors) — Give each numeric predictor a name. Reuse the same names at prediction time.
- [`OlsFields.intercept`](/foldy/docs/reference/stats/adapter/OlsFields/#member-intercept) — Set `false` to fix the intercept at zero. With all predictors at zero, OLS then predicts 0, logistic regression predicts a probability of 0.5 and Poisson regression predicts a count equal to the exposure (1 if omitted). Default `true`.
- [`OlsFields.confidence`](/foldy/docs/reference/stats/adapter/OlsFields/#member-confidence) — Confidence level strictly between 0 and 1. Default `0.95`.
- [`OlsFields.response`](/foldy/docs/reference/stats/adapter/OlsFields/#member-response) — The numeric outcome measured for each training row.
- [`OlsFields.covariance`](/foldy/docs/reference/stats/adapter/OlsFields/#member-covariance) — Use `HC3` for a heteroskedasticity-consistent covariance estimate. This changes standard errors, leaving fitted coefficients intact. Default `"classical"`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { FieldReader, FieldRow, Focus, OlsFields } from "@foldy/stats/adapter"

const Row = Schema.Struct({ x: Schema.Number, y: Schema.Number })
const x = Frame.field(Row, "x") satisfies Focus<number>
const y = Frame.field(Row, "y") satisfies FieldReader<(fields: Frame.Fields<typeof Row.Type>) => Frame.Expr<number>>
type Input = FieldRow<typeof x | typeof y>
const options: OlsFields<typeof y, { size: typeof x }> = {
  response: y, predictors: { size: x },
}
const data = Frame.fromRows<Input>([
  { x: 1, y: 3 }, { x: 2, y: 4 }, { x: 3, y: 6 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols(options), Effect.provide(Frame.local),
))
console.log(JSON.stringify(fit.n))
```

Expected output

```json
3
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`OlsOptions`](/foldy/docs/reference/stats/OlsOptions.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L44)
