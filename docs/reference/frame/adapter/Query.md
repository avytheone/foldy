# Query

`@foldy/frame/adapter` · type

The pipeable type behind frames and grouped queries. `K` is null for a frame and an object for pending group keys. This import is type-only. Build values through `Frame`.

```ts
import type { Query } from "@foldy/frame/adapter"
```

## TypeScript

```ts
class Query<out A extends object, out K extends object | null, out E, out R> extends Pipeable.Class {
    declare readonly [rowType]: readonly [
        row: A,
        keys: K
    ];
    readonly [planKey]: Plan<E, R>;
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type { Query } from "@foldy/frame/adapter"

type Row = { site: string }
const source: Query<Row, null, never, never> =
  Frame.fromRows([{ site: "A" }, { site: "A" }])
const grouped: Query<Row, { site: string }, never, never> =
  source.pipe(Frame.groupBy($ => ({ site: $.site })))
const read = grouped.pipe(
  Frame.summarize(() => ({ n: Frame.count() })),
  Frame.collect, Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"site":"A","n":2}]
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Grouped`](/foldy/docs/reference/frame/Frame.Grouped.md) · [`Plan`](/foldy/docs/reference/frame/adapter/Plan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/query.ts#L7)
