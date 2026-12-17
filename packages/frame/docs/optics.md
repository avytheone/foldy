# Field optics and selections

A **field optic** is a reusable way to point to a typed column. Pair it with a condition to make a **selection**. You can inspect the matching cells, change them in a new table or pass the same field to a model.

<!-- idea:optics -->

Side B takes 2 off prices of 20 or more. Staff can also set a minimum stock level. Which tags should they replace? What will the entire catalog look like after the discount?

## Get an optic from a schema

Define a field before you have a table. The module that owns the rule only needs `Selection` and Effect Schema.

```ts
import { Selection } from "@foldy/frame/selection"
import { Schema } from "effect"

const Offer = Schema.Struct({
  title: Schema.String, price: Schema.NumberFromString,
}).pipe(Selection.withOptics)

const price = Offer.optic($ => $.price)
const row = Schema.decodeSync(Offer)({ title: "Relay", price: "20" })
console.log(price.read(row), price.lens.replace(18, row))
```

The price decodes to the number 20. The lens returns a new record with a price of 18. Both `Offer.optic("price")` and `Offer.optic($ => $.price)` have the same type. The editor offers the eligible keys in both forms. The callback picks one key from the schema. It runs once when you create the field.

`Selection.withOptics` returns a new struct and leaves the original alone. Checks, annotations and codecs still work. If you change the fields with `mapFields`, apply `Selection.withOptics` to the new shape. For a plain struct you can also use `Frame.field(Offer, "price")`.

## Choose rows or change prices

Keep the minimum price at 20 and raise the minimum stock to 2. Relay has one copy left, so only Mono qualifies. Now move the price to 23. The selection becomes empty. All four albums still appear in the revised catalog.

<!-- interactive -->

```ts
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Effect, Schema } from "effect"

const Offer = Schema.Struct({
  title: Schema.String, price: Schema.NullOr(Schema.Number), copies: Schema.Int,
}).pipe(Selection.withOptics)
const title = Offer.optic("title")
const price = Offer.optic($ => $.price)
const sale = Selection.where(Offer, $ => $.price.gte(20).and($.copies.gte(1)))
const tags = sale.select(title, price)
const prices = sale.select(price)

const catalog = Frame.fromRows([
  { title: "Orbit", price: 18, copies: 2 },
  { title: "Relay", price: 20, copies: 1 },
  { title: "Mono", price: 22, copies: 3 },
  { title: "Dunes", price: null, copies: 6 },
])

const selected = catalog.pipe(Frame.select(tags))
const revised = catalog.pipe(Frame.update(prices, p => p.sub(2)))
const report = Effect.all([Frame.collect(selected), Frame.collect(revised)])
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

- `Frame.where(sale)` keeps the full rows for Relay and Mono. `Frame.select(tags)` keeps just their titles and original prices of 20 and 22.
- `Frame.update(prices, change)` keeps every row and column. Only the two qualifying prices change, to 18 and 20. Both `false` and `null` leave the price alone.

Each step reads its own input. Filtering **after** the discount would keep only Mono. The original catalog stays intact. Compare the two versions with [Frame.diff](combine.md) using `{ key: [title.name], compare: [price.name] }`.

## Reuse a selection

`Selection.where(Offer, test)` requires the decoded shape of `Offer` and accepts extra columns. Define a smaller contract for queries that use fewer inputs. For example, `const many = Selection.where(Offer.optic("copies").when(n => n.gt(100)))` requires only `copies`. A query using `many.select(price)` also needs `price`.

For a condition and a change on the same field, `const high = price.when(p => p.gte(20))` works directly in `Frame.where(high)` and `Frame.update(high, p => p.sub(2))`. The latter builds the same plan as `Frame.derive(high.over(p => p.sub(2)))`.

To read a fixed set of columns at particular [positions](queries.md), pass either choice to `Frame.select`.

| Choice | Rows in this catalog |
| --- | --- |
| `Selection.slice(1, 3).select(title, price)` | Relay, Mono |
| `Selection.takeAt([-1, 0, -1]).select(title)` | Dunes, Orbit, Dunes |

Positions refer to the current order. Sort by a unique key first if the order can vary. Positional and multi-column selections are read-only. For `Frame.update`, use one field and a predicate.

## Pass a field to a calculation

For a single expression, `$ => $.price` is enough. Create a field when several calculations use the same column. A query only needs the keys it reads. Pass a fixed list of fields to `Frame.select`, use `Frame.series(price)` for a [quantile](aggregation.md), or call `price.read($)` inside an expression.

On an ordinary record, `price.read(row)` returns the value. On the query's `$`, it builds a fresh expression. Save the **reader** for reuse. An expression captured from a different step will fail validation with `InvalidPlan`.

Pass a field directly to `Stats.describe(price)` or `Stats.correlation({ x: price, y: copies })`. Save these analyses alongside the selection and run them after `Frame.select`. [In-stock prices example](../../stats/examples/offer-prices.ts).

For regular sales data, use `Forecast.series({ requires: Sale.fields, time: day, value: copies })`. The [week 11 example](../../forecast/examples/week-11.ts) selects the training period with `day` and uses `copies` for both a summary and a forecast.

Here the same [bootstrap](../../stats/docs/resampling.md) options work on an array and a frame.

```ts
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { Effect, Schema } from "effect"

const Quote = Schema.Struct({ price: Schema.Finite, week: Schema.Int })
const price = Frame.field(Quote, "price")
const week = Frame.field(Quote, "week")
const rows = [18, 19, 21, 20, 22, 21, 19, 20].map((price, i) => ({
  price, week: 1 + Math.floor(i / 2),
}))
const sample = { value: price, clusterBy: week, random: { seed: 64723 }, resamples: 1000 }
const estimates = Effect.all([
  Stats.bootstrapMean(rows, sample),
  Stats.bootstrapMean(Frame.fromRows(rows), sample),
])
console.log(await Effect.runPromise(estimates.pipe(Effect.provide(Frame.local))))
```

Both runs give a mean of **20** and limits of **19 and 21**. Four weeks suffice to check the two paths. For reproducible resampling from a file, order the rows by a stable key first.

## Vary one input

An optic focuses on part of a value. A **lens** always finds one part and can replace it while preserving its surroundings. On a decoded offer, `price.lens.replace(18, offer)` returns a new offer. Compose the lens with another Effect optic to reach the same price inside a listing.

```ts
import { Frame } from "@foldy/frame"
import { Effect, Optic, Schema } from "effect"

const Offer = Schema.Struct({ title: Schema.String, price: Schema.Finite })
const price = Frame.field(Offer, "price")
const base = { shop: "Side B", offer: { title: "Relay", price: 20 } }
const focus = Optic.id<typeof base>().key("offer").compose(price.lens)

const cases = Frame.vary(base, focus, [18, 20, 22]).pipe(
  Frame.select($ => ({ shop: $.shop, title: $.offer.title, price: price.read($.offer) })),
)
console.table(await Effect.runPromise(Frame.collect(cases).pipe(Effect.provide(Frame.local))))
```

All three rows keep Side B and Relay. `Frame.vary` takes any total Effect lens and builds the rows **immediately in memory**. Each replacement starts from `base`. Order and repeats are preserved. The resulting frame is lazy and can go into [model.predict](../../stats/docs/models.md). With a traversal over a collection already in memory, use `Optic.getAll` to gather records before `Frame.fromRows`.

## Know the boundaries

- `Frame.field` takes one required scalar key of a plain `Schema.Struct`. A column can allow `null`. If a missing price means zero, `Frame.derive(price.over(p => p.fillNull(0)))` makes the result a `number`.
- If the key itself is optional, [Frame.requireValues("price")](queries.md) keeps rows with a price. Declare the field on a struct where `price` is required. The lens uses the decoded type. Replacements skip schema validation, so validate untrusted inputs separately.
- A field update is a regular `derive` projection. A conditional update builds `Frame.ifElse`. The executor sees ordinary expressions. Use lenses on records and keep the query's `$` for building expressions.
- Both [Polars](../../polars/docs/README.md) and the local executor can read nested struct fields. If `offer` is null, `price.read($.offer)` evaluates to `null` even if `price` is required on each offer. Locally, an absent parent key gives `undefined`. Updates target top-level columns. Arbitrary lens functions run in memory and never enter a Parquet plan.

[Runnable example](../examples/optics.ts) · [API](api.md#Frame.field)

[Why a record shop? Introduction to the Side B course](side-b.md)
