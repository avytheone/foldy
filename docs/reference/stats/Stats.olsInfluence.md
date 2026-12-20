# Stats.olsInfluence

`@foldy/stats` · function

Fit OLS once and keep per-row diagnostics for investigating observations that can change the fitted line. Supply a stable, unique `key`.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.olsInfluence(data, options)
data.pipe(Stats.olsInfluence(options))
```

Result `Analysis<OlsInfluence<A, K, Id>, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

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

### Direct call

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
const read = Stats.olsInfluence(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: OlsInfluence<Row, "size", number> = await Effect.runPromise(read)
console.log(JSON.stringify(
  (await Effect.runPromise(Frame.collect(result.diagnostics).pipe(
    Effect.provide(Frame.local),
  ))).map((row: Influence<number>) => [row.key, Number(row.leverage.toFixed(1))])
))
```

### Expected output of either program

```json
[[1,0.7],[2,0.3],[3,0.3],[4,0.7]]
```

## Behavior

Supply at least one named predictor and a response. The intercept defaults to true and confidence to 0.95. Fit more complete rows than coefficients, including the intercept. Redundant predictors give `SingularDesign`. A smaller sample gives `InsufficientData`.

The key participates in missing-value handling. Repeated keys among retained rows give `InvalidObservation`. Read the resulting diagnostics with `Frame.local` even when the training rows came from another executor.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object, const K extends string, Id extends Category>(options: WithFields<InfluenceOptions<A, K, Id>>): <E, R>(input: Frame<A, E, R>) => Analysis<OlsInfluence<A, K, Id>, E, R>
```

Overload 2

```ts
<V extends Focus<number | null>, const P extends Measures, I extends Focus<Category | null>>(options: OlsFields<V, P> & { readonly key: I; }): <A extends FieldRow<V | P[keyof P] | I>, E, R>(input: Frame<A, E, R>) => Analysis<OlsInfluence<A, keyof P & string, NonNullable<ReturnType<I["lens"]["get"]>>>, E, R>
```

Overload 3

```ts
<A extends object, E, R, const K extends string, Id extends Category>(input: Frame<A, E, R>, options: WithFields<InfluenceOptions<NoInfer<A>, K, Id>>): Analysis<OlsInfluence<A, K, Id>, E, R>
```

### Supporting types

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

## See also

- [Which week moved the line?](/foldy/docs/diagnostics.md)

- [Find the most influential shift](/foldy/docs/examples/stats/weekly-errors.md)

[`InfluenceOptions`](/foldy/docs/reference/stats/InfluenceOptions.md) · [`OlsInfluence`](/foldy/docs/reference/stats/OlsInfluence.md) · [`Influence`](/foldy/docs/reference/stats/Influence.md) · [`Stats.ols`](/foldy/docs/reference/stats/Stats.ols.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`Category`](/foldy/docs/reference/stats/Category.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`OlsFields`](/foldy/docs/reference/stats/adapter/OlsFields.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/influence.ts#L36)
