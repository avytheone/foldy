# Stats.covarianceMatrix

`@foldy/stats` · function

Compute a covariance matrix in the original measurement units. The diagonal contains the variances.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.covarianceMatrix(data, options)
data.pipe(Stats.covarianceMatrix(options))
```

Result `Analysis<Matrix<K, number>, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type CovarianceMatrixOptions, type NumericColumns } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
type Row = Frame.Row<typeof data>
const columns: NumericColumns<Row, "a" | "b"> = $ => ({ a: $.x, b: $.y })
const options: CovarianceMatrixOptions<Row, "a" | "b"> = { columns, ddof: 1 }
const read = data.pipe(
  Stats.covarianceMatrix(options),
  Effect.provide(Frame.local),
)
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type CovarianceMatrixOptions, type NumericColumns } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
type Row = Frame.Row<typeof data>
const columns: NumericColumns<Row, "a" | "b"> = $ => ({ a: $.x, b: $.y })
const options: CovarianceMatrixOptions<Row, "a" | "b"> = { columns, ddof: 1 }
const read = Stats.covarianceMatrix(data, options).pipe(
  Effect.provide(Frame.local),
)
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

### Expected output of either program

```json
-2
```

## Behavior

`ddof` is a nonnegative safe integer. The divisor is `n - ddof`. Use the default 1 for a sample estimate or 0 to describe the entire observed population.

Requires strictly more complete rows than `ddof`. Otherwise the analysis fails with `InsufficientData`. Constant columns contribute zero covariance.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object, const K extends string>(options: WithFields<CovarianceMatrixOptions<A, K>>): <E, R>(input: Frame<A, E, R>) => Analysis<Matrix<K, number>, E, R>
```

Overload 2

```ts
<const C extends Measures>(options: SampleOptions & { readonly columns: C; readonly ddof?: number; }): <E, R>(input: Frame<FieldRow<C[keyof C]>, E, R>) => Analysis<Matrix<keyof C & string, number>, E, R>
```

Overload 3

```ts
<A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: WithFields<CovarianceMatrixOptions<NoInfer<A>, K>>): Analysis<Matrix<K, number>, E, R>
```

### Supporting types

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

## See also

- [Plays and sales](/foldy/docs/correlation.md)

[`CovarianceMatrixOptions`](/foldy/docs/reference/stats/CovarianceMatrixOptions.md) · [`Matrix`](/foldy/docs/reference/stats/Matrix.md) · [`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L200)
