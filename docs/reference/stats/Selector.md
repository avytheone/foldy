# Selector

`@foldy/stats` · type

A function from a row’s field expressions to a measurement expression. It can return a nullable or optional cell. Use expression methods in the function.

```ts
import type { Selector } from "@foldy/stats"
```

## TypeScript

```ts
type Selector<A extends object, V> = (fields: Frame.Fields<A>) => Frame.Expr<V | null | undefined>;
```

### Other import paths

- `import type { Selector } from "@foldy/stats/adapter"` · `Selector`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Analysis, type Description, type Selector, type SampleOptions, type SampleSize,
} from "@foldy/stats"

type Row = { x: number | null }
const value: Selector<Row, number> = $ => $.x
const options: SampleOptions = { missing: "drop", maxRows: 2 }
const data = Frame.fromRows<Row>([{ x: 1 }, { x: null }])
const read: Analysis<Description, never, never> =
  Stats.describe(data, { value, ...options })
const { n, dropped }: SampleSize = await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify({ n, dropped }))
```

Expected output

```json
{"n":1,"dropped":1}
```

## See also

- [Statistics API](/foldy/docs/stats-api.md)

[`Column`](/foldy/docs/reference/stats/Column.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L7)
