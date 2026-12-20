# InfluenceOptions

`@foldy/stats` · type

Add a categorical observation identifier to OLS options. To join diagnostics back later, choose a row key that survives filtering and sorting.

```ts
import type { InfluenceOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface InfluenceOptions<A extends object, K extends string, Id extends Category> extends OlsOptions<A, K> {
    readonly key: Selector<A, Id>;
}
```

```ts
response: Selector<A, number>
covariance?: "classical" | "HC3"
predictors: NumericColumns<A, K>
intercept?: boolean
confidence?: number
missing?: "fail" | "drop"
maxRows?: number
```

- [`InfluenceOptions.key`](/foldy/docs/reference/stats/InfluenceOptions/#member-key) — Select a unique observation key so each diagnostic can be matched to the original row.
- [`InfluenceOptions.missing`](/foldy/docs/reference/stats/InfluenceOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`InfluenceOptions.maxRows`](/foldy/docs/reference/stats/InfluenceOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.
- [`InfluenceOptions.predictors`](/foldy/docs/reference/stats/InfluenceOptions/#member-predictors) — Give each numeric predictor a name. Reuse the same names at prediction time.
- [`InfluenceOptions.intercept`](/foldy/docs/reference/stats/InfluenceOptions/#member-intercept) — Set `false` to fix the intercept at zero. With all predictors at zero, OLS then predicts 0, logistic regression predicts a probability of 0.5 and Poisson regression predicts a count equal to the exposure (1 if omitted). Default `true`.
- [`InfluenceOptions.confidence`](/foldy/docs/reference/stats/InfluenceOptions/#member-confidence) — Confidence level strictly between 0 and 1. Default `0.95`.
- [`InfluenceOptions.response`](/foldy/docs/reference/stats/InfluenceOptions/#member-response) — The numeric outcome measured for each training row.
- [`InfluenceOptions.covariance`](/foldy/docs/reference/stats/InfluenceOptions/#member-covariance) — Use `HC3` for a heteroskedasticity-consistent covariance estimate. This changes standard errors, leaving fitted coefficients intact. Default `"classical"`.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type OlsInfluence, type InfluenceOptions, type Influence,
} from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
type Row = Frame.Row<typeof data>
const options: InfluenceOptions<Row, "size", number> = {
  key: $ => $.x, response: $ => $.y,
  predictors: $ => ({ size: $.x }),
}
const read = data.pipe(
  Stats.olsInfluence(options),
  Effect.provide(Frame.local),
)
const result: OlsInfluence<Row, "size", number> = await Effect.runPromise(read)
console.log(JSON.stringify(
  (await Effect.runPromise(Frame.collect(result.diagnostics).pipe(
    Effect.provide(Frame.local),
  ))).map((row: Influence<number>) => [row.key, Number(row.leverage.toFixed(1))])
))
```

Expected output

```json
[[1,0.7],[2,0.3],[3,0.3],[4,0.7]]
```

## See also

- [Which week moved the line?](/foldy/docs/diagnostics.md)

[`Stats.olsInfluence`](/foldy/docs/reference/stats/Stats.olsInfluence.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`OlsOptions`](/foldy/docs/reference/stats/OlsOptions.md) · [`Selector`](/foldy/docs/reference/stats/Selector.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/influence.ts#L11)
