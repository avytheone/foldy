# CorrelationMatrixOptions

`@foldy/stats` · type

Apply a single correlation method to all selected pairs. Each cell reports a coefficient or null.

```ts
import type { CorrelationMatrixOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface CorrelationMatrixOptions<A extends object, K extends string> extends MatrixOptions<A, K> {
    readonly method?: CorrelationMethod;
}
```

```ts
columns: NumericColumns<A, K>
missing?: "fail" | "drop"
maxRows?: number
```

- [`CorrelationMatrixOptions.method`](/foldy/docs/reference/stats/CorrelationMatrixOptions/#member-method) — Pearson for linear association, Spearman for average ranks or Kendall’s tau-b for ordered pairs. Default `"pearson"`.
- [`CorrelationMatrixOptions.missing`](/foldy/docs/reference/stats/CorrelationMatrixOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`CorrelationMatrixOptions.maxRows`](/foldy/docs/reference/stats/CorrelationMatrixOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.
- [`CorrelationMatrixOptions.columns`](/foldy/docs/reference/stats/CorrelationMatrixOptions/#member-columns) — Select the numeric variables by name. All cells use the same complete rows.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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

Expected output

```json
-1
```

## Behavior

Pearson (default) measures linear association. Spearman uses average ranks for ties. Kendall’s tau-b compares concordant and discordant pairs, taking ties into account.

## See also

- [Plays and sales](/foldy/docs/correlation.md)

[`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`MatrixOptions`](/foldy/docs/reference/stats/MatrixOptions.md) · [`CorrelationMethod`](/foldy/docs/reference/stats/CorrelationMethod.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L113)
