# What did the buyer know on day 3?

The last count was four. Backward fill brings a zero from day 5. Neither direction can fill Orbit.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/ordered-window.ts
```

[frame/examples/ordered-window.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/ordered-window.ts)

```ts
import { Frame } from "@foldy/frame"
import { Effect } from "effect"

export interface Count {
  sku: string
  day: number
  id: number
  copies: number | null
}

// Counts 3 and 4 share a day. The source sequence id breaks the tie.
export const counts: readonly Count[] = [
  { sku: "Relay", day: 1, id: 1, copies: null },
  { sku: "Relay", day: 2, id: 2, copies: 4 },
  { sku: "Relay", day: 3, id: 3, copies: null },
  { sku: "Relay", day: 3, id: 4, copies: null },
  { sku: "Relay", day: 5, id: 5, copies: 0 },
  { sku: "Relay", day: 6, id: 6, copies: null },
  { sku: "Orbit", day: 3, id: 7, copies: null },
]

export function history<E, R>(source: Frame<Count, E, R>) {
  return source.pipe(Frame.window({
    partitionBy: $ => [$.sku],
    orderBy: $ => [$.day.asc(), $.id.asc()],
    derive: ($, w) => ({
      position: w.rowNumber(),
      twoBack: w.lag($.copies, 2),
      next: w.lead($.copies),
      lastKnown: w.forwardFill($.copies),
      // A retrospective view only. Later counts were unavailable on the day of sale.
      nextKnown: w.backwardFill($.copies),
    }),
  }))
}

if (import.meta.main) {
  const program = history(Frame.fromRows(counts)).pipe(
    Frame.select($ => ({
      id: $.id, position: $.position, twoBack: $.twoBack, next: $.next,
      lastKnown: $.lastKnown, nextKnown: $.nextKnown,
    })),
    Frame.collect,
    Effect.provide(Frame.local),
  )
  console.log(JSON.stringify(await Effect.runPromise(program), null, 2))
}
```

Forward fill carries the last known observation into a gap. Backward fill borrows the next one. Only the former uses information already available at the time, assuming the observations arrived in order.

[Window functions](/foldy/docs/window.md)

## API in this code

[`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
