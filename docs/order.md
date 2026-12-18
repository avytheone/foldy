# Price the order

If the price varies by item, calculate each line’s cost before adding anything up. A **computed column** keeps that intermediate answer next to its inputs so you can check each line of the bill.

**Computed columns**. Two jobs run for 3 and 5 minutes. Their rates are 2 and 4 credits per minute.

- Time → 8 minutes. Adding durations answers how much compute time the jobs consumed.
- Cost → 26 credits. Work out the cost of each job first. The first costs 6 credits and the second 20.

We want six copies of every low-stock title by Saturday. The distributor charges $12 for Relay and $14 for Orbit. Is $120 enough?

## Match a price to each title

Start with the two results from [the first query](/foldy/docs/start.md). Each row needs a price from a second table. The name shared by both tables is `title`. Real catalogs often have several editions of one album, so use a release ID there.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const low = Frame.fromRows([
  { title: "Relay", copies: 1 },
  { title: "Orbit", copies: 2 },
])
const prices = Frame.fromRows([
  { title: "Orbit", cents: 1400 },
  { title: "Relay", cents: 1200 },
])
const order = low.pipe(
  Frame.join(prices, {
    on: ["title"], how: "inner", cardinality: "many-to-one",
  }),
  Frame.derive($ => ({ buy: Frame.literal(6).sub($.copies) })),
  Frame.select($ => ({ title: $.title, buy: $.buy, cost: $.buy.mul($.cents) })),
)
console.table(await Effect.runPromise(Frame.collect(order).pipe(Effect.provide(Frame.local))))
```

`many-to-one` checks that there is at most one quote per known title. It does not check that every title has a quote. We use `inner` because both prices are known here. If you don’t control the price list, [check for missing quotes with a left join](/foldy/docs/combine.md) before approving the order.

## Keep the right columns

`derive` adds `buy` while keeping the original columns. `select` shapes the final order. A second step lets us use `buy` in the expression for `cost`. We store the prices in cents.

| title | buy | cost |
| --- | ---: | ---: |
| Relay | 5 | 6000 |
| Orbit | 4 | 5600 |

## Check the total

Run the [complete order](/foldy/docs/examples/frame/restock.md) from the repository root. It reads the shelf, prices the lines and totals them from the same [snapshot](/foldy/docs/execution.md).

```sh
bun packages/frame/examples/restock.ts
```

The answer is **nine records for $116**, leaving $4. Change the target in `Frame.literal(6)` to seven. The two extra copies add $26, bringing the order over budget.

When the boxes arrive, compare the shelf before and after the delivery. In [delivery.ts](/foldy/docs/examples/frame/delivery.md), one unexpected title appears and another goes missing. Can you spot them in the diff?

Once you have enough receipts, return to Relay and [plan the next order from a sales forecast](/foldy/docs/forecast.md).

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`expr.mul`](/foldy/docs/reference/frame/expr.mul.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
