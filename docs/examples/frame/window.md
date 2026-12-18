# Did stock fall overnight?

Relay lost four copies since the last count. Tuesday is missing, so the one-day change is unknown.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/window.ts
```

[frame/examples/window.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/window.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// On Tuesday nobody counted Relay. Which days can we actually compare?
const counts = Frame.fromRows([
  { title: "Relay", day: 1, copies: 5 },
  { title: "Relay", day: 2, copies: null },
  { title: "Orbit", day: 2, copies: 4 },
  { title: "Relay", day: 3, copies: 1 },
  { title: "Orbit", day: 3, copies: 2 },
])

const compare = (input: typeof counts) => input.pipe(
  Frame.window({
    partitionBy: $ => [$.title],
    orderBy: $ => [$.day.asc()],
    derive: ($, w) => ({ prior: w.lag($.copies) }),
  }),
  Frame.where($ => $.day.eq(3)),
  Frame.select($ => ({ title: $.title, drop: $.prior.sub($.copies) })),
  Frame.orderBy($ => [$.title.asc()]),
  Frame.collect,
)

const report = Effect.all({
  previousEntry: compare(counts),
  previousCount: compare(counts.pipe(Frame.requireValues("copies"))),
})

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))), null, 2))
```

A window lets each row use information from its neighbors while keeping the original rows. To calculate a change, identify the series, order it by time and check how far back the previous row really is.

[Window functions](/foldy/docs/window.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
