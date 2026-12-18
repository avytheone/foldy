# How much will the order cost?

Five copies of Relay and four of Orbit cost 11,600 cents. Both the line items and total come from the same snapshot.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/restock.ts
```

When copying this program, include these files in the same folder.

- [shelf.ts](/foldy/docs/examples/frame/shelf.md)

[frame/examples/restock.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/restock.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { lowStock } from "./shelf.ts"

// The distributor quotes wholesale prices in cents. Refill each low title to six.
const prices = Frame.fromRows([
  { title: "Orbit", cents: 1400 },
  { title: "Relay", cents: 1200 },
])

export const order = lowStock(3).pipe(
  Frame.join(prices, { on: ["title"], how: "inner", cardinality: "many-to-one" }),
  Frame.derive($ => ({ buy: Frame.literal(6).sub($.copies) })),
  Frame.select($ => ({ title: $.title, buy: $.buy, cost: $.buy.mul($.cents) })),
)

export const bill = Frame.withMaterialized(order, lines => Effect.all({
  lines: Frame.collect(lines),
  totals: lines.pipe(
    Frame.summarize($ => ({ records: Frame.sum($.buy), cents: Frame.sum($.cost) })),
    Frame.collect,
  ),
}))

if (import.meta.main) console.log(JSON.stringify(await Effect.runPromise(bill.pipe(Effect.provide(Frame.local))), null, 2))
```

If the price varies by item, calculate each line’s cost before adding anything up. A computed column keeps that intermediate answer next to its inputs so you can check each line of the bill.

[Price the order](/foldy/docs/order.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`expr.mul`](/foldy/docs/reference/frame/expr.mul.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
