# What share of sales came from members?

For Relay, one of two known flags is true. Count every receipt and that same sale represents just one third.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/groups.ts
```

[frame/examples/groups.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/groups.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// One row per sale. A null means the register lost the member flag.
const sales = Frame.fromRows([
  { title: "Relay", member: true, units: 2 },
  { title: "Relay", member: null, units: 1 },
  { title: "Relay", member: false, units: 1 },
  { title: "Orbit", member: true, units: 2 },
])

export const byTitle = sales.pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({
    sales: Frame.count(),
    copies: Frame.sum($.units),
    amongKnown: Frame.share($.member),
    amongAll: Frame.ratio(Frame.countWhere($.member), Frame.count()),
  })),
  Frame.orderBy($ => [$.copies.desc(), $.title.asc()]),
)

if (import.meta.main) console.table(await Effect.runPromise(Frame.collect(byTitle).pipe(Effect.provide(Frame.local))))
```

A group collects rows with the same key. An aggregate turns their values into one answer, such as a count, sum or average. First decide what one output row should stand for.

[Groups and quantiles](/foldy/docs/aggregation.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
