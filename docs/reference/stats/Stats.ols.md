# Stats.ols

`@foldy/stats` · function

Fit ordinary least squares to one numeric response. The keys returned by `predictors` name the coefficients in the result. Use `Stats.Ols` for a versioned declaration with a persistence codec.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.ols(data, options)
data.pipe(Stats.ols(options))
```

Result `Analysis<OlsFit<A, K>, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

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

### Direct call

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
const read = Stats.ols(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: OlsFit<Row, "size"> = await Effect.runPromise(read)
console.log(JSON.stringify(Number(result.coefficients.size.estimate.toFixed(2))))
```

### Expected output of either program

```json
2
```

## Behavior

Supply at least one named predictor and a response. The intercept defaults to true and confidence to 0.95. Fit more complete rows than coefficients, including the intercept. Redundant predictors give `SingularDesign`. A smaller sample gives `InsufficientData`.

`covariance` defaults to `"classical"`. Use `"HC3"` for standard errors robust to unequal residual variance. It keeps point estimates but changes inference. An observation with leverage near 1 can make HC3 undefined.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object, const K extends string>(options: WithFields<OlsOptions<A, K>>): <E, R>(input: Frame<A, E, R>) => Analysis<OlsFit<A, K>, E, R>
```

Overload 2

```ts
<V extends Focus<number | null>, const P extends Measures>(options: OlsFields<V, P>): <A extends FieldRow<V | P[keyof P]>, E, R>(input: Frame<A, E, R>) => Analysis<OlsFit<A, keyof P & string>, E, R>
```

Overload 3

```ts
<A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: WithFields<OlsOptions<NoInfer<A>, K>>): Analysis<OlsFit<A, K>, E, R>
```

### Supporting types

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

## See also

- [Forecasting sales](/foldy/docs/regression.md)

[`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md) · [`OlsOptions`](/foldy/docs/reference/stats/OlsOptions.md) · [`OlsFit`](/foldy/docs/reference/stats/OlsFit.md) · [`Stats.predict`](/foldy/docs/reference/stats/Stats.predict.md) · [`Stats.olsInfluence`](/foldy/docs/reference/stats/Stats.olsInfluence.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`OlsFields`](/foldy/docs/reference/stats/adapter/OlsFields.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L227)
