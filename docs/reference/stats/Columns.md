# Columns

`@foldy/stats` · type

A group of named numeric inputs. Supply one projection function or a dictionary of fields and selectors. The keys become feature or matrix names.

```ts
import type { Columns } from "@foldy/stats"
```

## TypeScript

```ts
type Columns<A extends object, K extends string, V = number | null | undefined> = ((fields: Frame.Fields<A>) => Readonly<Record<K, Frame.Expr<V>>>) | Readonly<Record<K, Reader<(fields: Frame.Fields<A>) => Frame.Expr<V>>>>;
```

### Supporting types

```ts
type Reader<F> = F | FieldReader<F>;
```

### Other import paths

- `import type { Columns } from "@foldy/stats/adapter"` · `Columns`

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

- [Statistics API](/foldy/docs/stats-api.md)

[`Column`](/foldy/docs/reference/stats/Column.md) · [`NumericColumns`](/foldy/docs/reference/stats/NumericColumns.md) · [`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L34)
