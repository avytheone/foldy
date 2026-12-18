# Analyze in-stock prices

Reuse field optics for a summary, correlation and bootstrap. Six prices average 21. One price is missing.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/offer-prices.ts
```

[stats/examples/offer-prices.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/offer-prices.ts)

```ts
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"
import { Effect, Schema } from "effect"

export const Offer = Schema.Struct({
  shop: Schema.String,
  price: Schema.NullOr(Schema.Number),
  copies: Schema.Int,
}).pipe(Selection.withOptics)

const price = Offer.optic($ => $.price)
const copies = Offer.optic("copies")
const shop = Offer.optic("shop")

// Keep the rules independent of the catalog, its other columns and its executor.
export const inStock = Selection.where(copies.when(n => n.gt(0))).select(shop, price, copies)
export const prices = Stats.describe(price)
export const association = Stats.correlation({ x: price, y: copies })
export const interval = Stats.bootstrapMean({ value: price, clusterBy: shop, random: { seed: 64723 } })

export const offers: ReadonlyArray<typeof Offer.Type> = [
  { shop: "A", price: 18, copies: 2 }, { shop: "B", price: 20, copies: 1 },
  { shop: "A", price: 22, copies: 3 }, { shop: "B", price: null, copies: 6 },
  { shop: "C", price: 40, copies: 0 }, { shop: "B", price: 16, copies: 4 },
  { shop: "C", price: 24, copies: 7 }, { shop: "C", price: 26, copies: 2 },
]

if (import.meta.main) {
  const available = Frame.fromRows(offers).pipe(Frame.select(inStock))
  const report = Frame.withMaterialized(available, sample => Effect.all({
    summary: sample.pipe(prices),
    relation: sample.pipe(association),
    estimate: sample.pipe(interval),
  }))
  const { summary, relation, estimate } = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
  console.log({
    measured: summary.n, missing: summary.dropped, mean: summary.mean,
    correlation: relation.coefficient, interval: [estimate.lower, estimate.upper],
  })
}
```

A sample is the set of observations you’re using to answer a question. Start by counting them. Compare the average with the middle value, the median. A large difference is a reason to look for unusual observations.

[Statistics at Side B](/foldy/docs/stats.md)

## API in this code

[`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Stats.describe`](/foldy/docs/reference/stats/Stats.describe.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
