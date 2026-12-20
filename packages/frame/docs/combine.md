# Join, concat and diff

A **join** looks up related rows in another table by a shared key. Decide whether to keep records with no match. Check for duplicate keys too, since two matches can turn one input row into two.

<!-- idea:join -->

Five copies of Relay are on the order. The distributor sends two prices for the same edition. A careless join could put ten copies on the invoice.

## Check the price list

Compare the results when the price for Relay is present, missing or duplicated. The [runnable example](../examples/join.ts) uses the same inputs.

<!-- interactive -->

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const order = Frame.fromRows([{ title: "Relay", buy: 5 }, { title: "Orbit", buy: 4 }])
const prices = Frame.fromRows([{ title: "Orbit", cents: 1400 }])

const quoted = order.pipe(Frame.join(prices, {
  on: ["title"], how: "left", cardinality: "many-to-one",
}))
console.table(await Effect.runPromise(Frame.collect(quoted).pipe(Effect.provide(Frame.local))))
```

`left` keeps every order line. Relay has `cents: null`, so TypeScript makes the new column nullable. `inner` keeps only matches. Use `Frame.join(order, prices, options)` for a direct call, or save `Frame.join(prices, options)` for several reports.

| `cardinality` | Where keys must be unique |
| --- | --- |
| `many-to-one` | Right input, such as a price list |
| `one-to-many` | Left input |
| `one-to-one` | Both inputs |
| `many-to-many` | Neither side. Two rows against three yield six pairs. |

A duplicate on a constrained side fails with `DataViolation`, even when it has no match or the repeated prices agree. An outer `limit` or `preview` cannot bypass this check.

For a composite key, list all fields in `on`. A missing, `null` or `undefined` component prevents matching and excludes the key from uniqueness checks. For `inner` and `left`, rename overlapping non-key fields with `Frame.select`. A name collision is an `InvalidPlan`.

**Empty price list?** A left join needs column names to fill missing cells with `null`. Give an empty input a `Schema.Struct` via `Frame.fromRows([], { schema })` or declare a projection. TypeScript types disappear at runtime.

## Find sales outside the catalog

A filtering join keeps each left row at most once. Use `semi` to keep rows with a match, or `anti` for those with no match. The output follows the left input order and contains only its fields.

<!-- idea:join-filter -->

In [the sales example](../examples/filter-joins.ts), two sales of SKU 1 meet two entries for SKU 1. An inner join gives four pairs. With `many-to-many`, `semi` keeps both sales once. `anti` finds IDs 13 and 14, one unknown SKU and one missing SKU. Both tables can have a non-key column named `id`. The same [cardinality checks](join-tables.md) apply even to rows the filter removes.

Next try [reconciling both lists](outer-reconciliation.md) or [finding a price at sale time](../../quality/docs/prices-at-sale.md).

## Append another batch

**Concatenation** stacks batches with the same columns. It’s a good way to read a month of daily exports. If one batch overlaps another, decide what counts as a duplicate before computing totals.

<!-- idea:concat -->

`Frame.concat(shop, web)` appends rows in input order and preserves repeats. Use [the late upload example](../examples/concat.ts) to rename fields before concatenation, then pick the latest revision of each receipt.

Column names must agree. Their order can differ. Concat performs no coercion. `Frame.check` can compare declared names before reading. For streams with unknown columns, an extra field can fail immediately. A missing field might only be discovered at the end of a nonempty stream. Declare optional fields in the schema when an entire batch may omit them.

## Compare deliveries

A **snapshot comparison** uses a key to identify the same record in two versions. Choose which fields count as a change. A new key and a vanished key are separate events.

<!-- idea:diff -->

Return to the shelf after checking the price list. These are two complete stock counts, one before the delivery and one after it. Titles are unique here. [Try the change log](compare-snapshots.md) on another pair of tables.

[delivery.ts](../examples/delivery.ts) calls `before.pipe(Frame.diff(after, { key: ["title"], compare: ["copies"] }))`. Orbit and Relay have `kind: "changed"`. Signals is `added` with `before: null`. Mono is `removed` with `after: null`. Dunes is unchanged and absent from the result.

Keys must be present and unique on both sides. A zero key works. A null key fails. An empty diff only promises equality on the selected fields. The error and service types of both inputs survive all three operations.

[Why a record shop? Introduction to the Side B course](side-b.md)
