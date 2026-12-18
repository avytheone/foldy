# Which records are running low?

Relay has one copy left and Orbit has two. Mono is right on the threshold, so it stays off the list.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/shelf.ts
```

[frame/examples/shelf.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/shelf.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

export const shelf = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Dunes", copies: 6 },
  { title: "Relay", copies: 1 },
  { title: "Mono", copies: 3 },
])

export const lowStock = (below: number) => shelf.pipe(
  Frame.where($ => $.copies.lt(below)),
  Frame.orderBy($ => [$.copies.asc(), $.title.asc()]),
)

if (import.meta.main) {
  const report = lowStock(3).pipe(Frame.collect, Effect.provide(Frame.local))
  console.table(await Effect.runPromise(report))
}
```

A filter asks one yes-or-no question per row. We want counts strictly below three. Changing “below” to “at most” would include items right on the threshold.

[Get started](/foldy/docs/start.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
