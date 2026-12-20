# NumericColumns

`@foldy/stats` · type

The expression projection for a set of numeric columns. The type parameter `K` keeps the result keys literal for later lookup.

```ts
import type { NumericColumns } from "@foldy/stats"
```

## TypeScript

```ts
type NumericColumns<A extends object, K extends string> = (fields: Frame.Fields<A>) => Readonly<Record<K, Frame.Expr<number | null | undefined>>>;
```

### Other import paths

- `import type { NumericColumns } from "@foldy/stats/adapter"` · `NumericColumns`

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

## See also

- [Statistics API](/foldy/docs/stats-api.md)

[`Columns`](/foldy/docs/reference/stats/Columns.md) · [`Column`](/foldy/docs/reference/stats/Column.md) · [`Stats.covarianceMatrix`](/foldy/docs/reference/stats/Stats.covarianceMatrix.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L8)
