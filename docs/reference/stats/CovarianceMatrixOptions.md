# CovarianceMatrixOptions

`@foldy/stats` · type

Apply a shared normalization to every covariance and variance in the matrix.

```ts
import type { CovarianceMatrixOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface CovarianceMatrixOptions<A extends object, K extends string> extends MatrixOptions<A, K> {
    readonly ddof?: number;
}
```

```ts
columns: NumericColumns<A, K>
missing?: "fail" | "drop"
maxRows?: number
```

- [`CovarianceMatrixOptions.ddof`](/foldy/docs/reference/stats/CovarianceMatrixOptions/#member-ddof) — Divide by `n - ddof`. Use a nonnegative safe integer. Fewer than `ddof + 1` complete rows gives `InsufficientData`. Default `1`.
- [`CovarianceMatrixOptions.missing`](/foldy/docs/reference/stats/CovarianceMatrixOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`CovarianceMatrixOptions.maxRows`](/foldy/docs/reference/stats/CovarianceMatrixOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.
- [`CovarianceMatrixOptions.columns`](/foldy/docs/reference/stats/CovarianceMatrixOptions/#member-columns) — Select the numeric variables by name. All cells use the same complete rows.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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

Expected output

```json
-2
```

## Behavior

`ddof` is a nonnegative safe integer. The divisor is `n - ddof`. Use the default 1 for a sample estimate or 0 to describe the entire observed population.

## See also

- [Plays and sales](/foldy/docs/correlation.md)

[`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md) · [`MatrixOptions`](/foldy/docs/reference/stats/MatrixOptions.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L116)
