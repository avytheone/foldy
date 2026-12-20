# Column

`@foldy/stats` · type

A compatible field optic or selector for a single role of type `V` on rows `A`. A field uses its decoded type without revalidating the data.

```ts
import type { Column } from "@foldy/stats"
```

## TypeScript

```ts
type Column<A extends object, V> = Reader<Selector<A, V>>;
```

### Supporting types

```ts
type Reader<F> = F | FieldReader<F>;
```

### Other import paths

- `import type { Column } from "@foldy/stats/adapter"` · `Column`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type Column, type Statistic, type Description, type DescribeOptions } from "@foldy/stats"

const Row = Schema.Struct({ x: Schema.Number })
const field = Frame.field(Row, "x")
const value: Column<typeof Row.Type, number> = field
const engine: Stats.Engine<"describe"> = Stats
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const describe: Statistic<{ value: "number" }, DescribeOptions, Description> =
  engine.describe
const read = describe(data, { value }).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify((await Effect.runPromise(read)).mean))
```

Expected output

```json
2
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Selector`](/foldy/docs/reference/stats/Selector.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`Columns`](/foldy/docs/reference/stats/Columns.md) · [`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L18)
