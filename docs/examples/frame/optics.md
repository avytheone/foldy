# Which price tags need changing?

Two titles qualify. The revised catalog keeps all four. Read the last and first tags, then try three prices for Relay.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/optics.ts
```

[frame/examples/optics.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/optics.ts)

```ts
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Effect, Schema } from "effect"

const Offer = Schema.Struct({
  title: Schema.String, price: Schema.NullOr(Schema.Number), copies: Schema.Int,
}).pipe(Selection.withOptics)
const title = Offer.optic("title")
const price = Offer.optic($ => $.price)

// These choices can live in a separate module that imports only Selection and Schema.
function promotion(minPrice: number, minCopies: number) {
  const sale = Selection.where(Offer, $ => $.price.gte(minPrice).and($.copies.gte(minCopies)))
  return { tags: sale.select(title, price), prices: sale.select(price) }
}

const relay = { title: "Relay", price: 20, copies: 1 }
export const catalog = Frame.fromRows([
  { title: "Orbit", price: 18, copies: 2 },
  relay,
  { title: "Mono", price: 22, copies: 3 },
  { title: "Dunes", price: null, copies: 6 },
])

export function markdown(minPrice: number, minCopies = 1) {
  const { tags, prices } = promotion(minPrice, minCopies)
  return Effect.all({
    selected: catalog.pipe(Frame.select(tags), Frame.collect),
    revised: catalog.pipe(Frame.update(prices, p => p.sub(2)), Frame.collect),
  })
}

if (import.meta.main) {
  const alternatives = Frame.vary(relay, price.lens, [18, 20, 22])
  const sample = Selection.takeAt([-1, 0]).select(title, price)
  const report = Effect.all({
    offers: markdown(20), ends: catalog.pipe(Frame.select(sample), Frame.collect), cases: Frame.collect(alternatives),
  })
  const { offers, ends, cases } = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
  console.table(offers.selected)
  console.table(offers.revised)
  console.table(ends)
  console.table(cases)
}
```

A field optic is a reusable way to point to a typed column. Pair it with a condition to make a selection. You can inspect the matching cells, change them in a new table or pass the same field to a model.

[Field optics and selections](/foldy/docs/optics.md)

## API in this code

[`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`expr.gte`](/foldy/docs/reference/frame/expr.gte.md) · [`expr.and`](/foldy/docs/reference/frame/expr.and.md) · [`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.update`](/foldy/docs/reference/frame/Frame.update.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.vary`](/foldy/docs/reference/frame/Frame.vary.md) · [`field.lens`](/foldy/docs/reference/frame/field.lens.md) · [`Selection.takeAt`](/foldy/docs/reference/frame/selection/Selection.takeAt.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
