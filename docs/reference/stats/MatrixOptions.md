# MatrixOptions

`@foldy/stats` · type

Return a nonempty record of named numeric expressions from `columns`. The method overloads also accept a dictionary of compatible fields. One missing selected value excludes that row from the whole matrix by default.

```ts
import type { MatrixOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface MatrixOptions<A extends object, K extends string> extends SampleOptions {
    readonly columns: NumericColumns<A, K>;
}
```

```ts
missing?: "fail" | "drop"
maxRows?: number
```

- [`MatrixOptions.missing`](/foldy/docs/reference/stats/MatrixOptions/#member-missing) — By default, drop whole rows with `null` or `undefined` in any selected field before validating the remaining cells. With `fail`, missing values are errors. A retained `NaN` or infinity gives `InvalidObservation`. Default `"drop"`.
- [`MatrixOptions.maxRows`](/foldy/docs/reference/stats/MatrixOptions/#member-maxRows) — Nonnegative safe integer limiting input rows before dropping missing observations. Omit for no cap. Exceeding it fails with `Frame.OutputLimitExceeded`.
- [`MatrixOptions.columns`](/foldy/docs/reference/stats/MatrixOptions/#member-columns) — Select the numeric variables by name. All cells use the same complete rows.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type WithFields, type MatrixOptions, type Columns } from "@foldy/stats"

const Row = Schema.Struct({ width: Schema.Number, height: Schema.Number })
type Row = typeof Row.Type
const columns: Columns<Row, "x" | "y"> = {
  x: Frame.field(Row, "width"), y: Frame.field(Row, "height"),
}
const options: WithFields<MatrixOptions<Row, "x" | "y">> = { columns }
const input = Frame.fromRows([{ width: 2, height: 3 }, { width: 4, height: 9 }])
const read = Stats.covarianceMatrix(input, options).pipe(Effect.provide(Frame.local))
const result = await Effect.runPromise(read)
console.log(JSON.stringify(result.values.x.y))
```

Expected output

```json
6
```

## See also

- [Plays and sales](/foldy/docs/correlation.md)

[`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md) · [`WithFields`](/foldy/docs/reference/stats/WithFields.md) · [`SampleOptions`](/foldy/docs/reference/stats/SampleOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/correlation.ts#L110)
