# Separate web and shop sales

Relay sold two copies in each channel. Orbit sold only in the shop, so its web cell is filled with zero.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/pivot.ts
```

[frame/examples/pivot.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/pivot.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const sales = Frame.fromRows([
  { title: "Relay", channel: "shop", units: 1 },
  { title: "Orbit", channel: "shop", units: 2 },
  { title: "Relay", channel: "web", units: 2 },
  { title: "Relay", channel: "shop", units: 1 },
])

// Each title/channel pair must have at most one value before the pivot.
const sheet = sales.pipe(
  Frame.groupBy($ => ({ title: $.title, channel: $.channel })),
  Frame.summarize($ => ({ copies: Frame.sum($.units) })),
  Frame.pivot({ index: ["title"], columns: "channel", values: "copies", levels: ["shop", "web"], fill: 0 }),
  Frame.orderBy($ => [$.title.asc()]),
)
const chart = sheet.pipe(Frame.unpivot({ columns: ["shop", "web"], namesTo: "channel", valuesTo: "copies" }))
const views = Effect.all({ sheet: Frame.collect(sheet), chart: Frame.collect(chart) })

console.log(JSON.stringify(await Effect.runPromise(views.pipe(Effect.provide(Frame.local))), null, 2))
```

A pivot turns values of one field into column headings. Use it to compare categories side by side. The reverse operation puts each category on its own row for a chart or another calculation.

[Pivot and unpivot](/foldy/docs/reshape.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.pivot`](/foldy/docs/reference/frame/Frame.pivot.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.unpivot`](/foldy/docs/reference/frame/Frame.unpivot.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
