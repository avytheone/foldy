# Сравнить цены пластинок в наличии

Передаём одни и те же оптики в сводку, корреляцию и бутстреп. Среднее по шести ценам равно 21. Одна цена неизвестна.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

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

Выборка — это наблюдения, по которым вы отвечаете на вопрос. Для начала посчитайте, сколько их. Сравните среднее с медианой, значением в середине упорядоченного списка. Если они далеко друг от друга, поищите необычные наблюдения.

[Статистика в Side B](/foldy/ru/docs/stats.md)

## API в коде

[`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md) · [`Stats.bootstrapMean`](/foldy/ru/docs/reference/stats/Stats.bootstrapMean.md) · [`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
