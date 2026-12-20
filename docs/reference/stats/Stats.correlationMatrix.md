# Stats.correlationMatrix

`@foldy/stats` · function

Compute every pairwise coefficient on one shared sample. Select named measures in `columns`. Literal names become the keys on both axes.

```ts
import { Stats } from "@foldy/stats"
```

```text
Stats.correlationMatrix(data, options)
data.pipe(Stats.correlationMatrix(options))
```

Result `Analysis<Matrix<K, number | null>, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Matrix, type CorrelationMatrixOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const options: CorrelationMatrixOptions<Frame.Row<typeof data>, "a" | "b"> = {
  columns: $ => ({ a: $.x, b: $.y }),
}
const read = data.pipe(
  Stats.correlationMatrix(options),
  Effect.provide(Frame.local),
)
const result: Matrix<"a" | "b", number | null> = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Matrix, type CorrelationMatrixOptions } from "@foldy/stats"

const data = Frame.fromRows([{ x: 1, y: 6 }, { x: 2, y: 4 }, { x: 3, y: 2 }])
const options: CorrelationMatrixOptions<Frame.Row<typeof data>, "a" | "b"> = {
  columns: $ => ({ a: $.x, b: $.y }),
}
const read = Stats.correlationMatrix(data, options).pipe(
  Effect.provide(Frame.local),
)
const result: Matrix<"a" | "b", number | null> = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.a.b))
```

### Expected output of either program

```json
-1
```

## Behavior

Pearson (default) measures linear association. Spearman uses average ranks for ties. Kendall’s tau-b compares concordant and discordant pairs, taking ties into account.

Requires two complete rows or more. A constant column has null entries, including its diagonal. For uncertainty on a single pair use `Stats.correlation`.

A frame analysis collects the selected columns in memory. `maxRows` applies before dropping incomplete rows. With `missing: "drop"` (default), a missing cell excludes its whole row. Choose `"fail"` for `InvalidObservation`. See `SampleOptions` and `Analysis` for execution details.

## TypeScript

Overload 1

```ts
<A extends object, const K extends string>(options: WithFields<CorrelationMatrixOptions<A, K>>): <E, R>(input: Frame<A, E, R>) => Analysis<Matrix<K, number | null>, E, R>
```

Overload 2

```ts
<const C extends Measures>(options: SampleOptions & { readonly columns: C; readonly method?: CorrelationMethod; }): <E, R>(input: Frame<FieldRow<C[keyof C]>, E, R>) => Analysis<Matrix<keyof C & string, number | null>, E, R>
```

Overload 3

```ts
<A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: WithFields<CorrelationMatrixOptions<NoInfer<A>, K>>): Analysis<Matrix<K, number | null>, E, R>
```

### Supporting types

```ts
type Measures = Readonly<Record<string, Focus<number | null>>>;
```

## See also

- [Plays and sales](/foldy/docs/correlation.md)

- [What happened on launch night?](/foldy/docs/examples/stats/audience.md)

[`CorrelationMatrixOptions`](/foldy/docs/reference/stats/CorrelationMatrixOptions.md) · [`Matrix`](/foldy/docs/reference/stats/Matrix.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md) · [`Analysis`](/foldy/docs/reference/stats/Analysis.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Focus`](/foldy/docs/reference/stats/adapter/Focus.md) · [`CorrelationMethod`](/foldy/docs/reference/stats/CorrelationMethod.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L172)
