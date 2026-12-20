# Join, concat and diff

A **join** looks up related rows in another table by a shared key. Decide whether to keep records with no match. Check for duplicate keys too, since two matches can turn one input row into two.

**Joining by key**. Two failed requests carry user IDs 3 and 7. The directory only knows user 3.

- Matches only → 1 request. An inner join loses the other failure. Useful if you only need known users.
- Keep all requests → 2 requests. A left join keeps both. The missing name for user 7 tells you what to investigate.

Five copies of Relay are on the order. The distributor sends two prices for the same edition. A careless join could put ten copies on the invoice.

## Check the price list

Compare the results when the price for Relay is present, missing or duplicated. The [runnable example](/foldy/docs/examples/frame/join.md) uses the same inputs.

[Open the interactive example](/foldy/docs/combine/#demo-combine)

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

**Matching by existence**. Four trips use route A, A, B and one missing route. The timetable lists A twice and has a blank route. What survives?

- Inner → Four pairs. Each trip on A matches two departures.
- Semi → Two trips on A. A single match is enough to keep each trip once.
- Anti → Trip B and the gap. The missing routes cannot identify one another.

In [the sales example](/foldy/docs/examples/frame/filter-joins.md), two sales of SKU 1 meet two entries for SKU 1. An inner join gives four pairs. With `many-to-many`, `semi` keeps both sales once. `anti` finds IDs 13 and 14, one unknown SKU and one missing SKU. Both tables can have a non-key column named `id`. The same [cardinality checks](/foldy/docs/join-tables.md) apply even to rows the filter removes.

Next try [reconciling both lists](/foldy/docs/outer-reconciliation.md) or [finding a price at sale time](/foldy/docs/prices-at-sale.md).

## Append another batch

**Concatenation** stacks batches with the same columns. It’s a good way to read a month of daily exports. If one batch overlaps another, decide what counts as a duplicate before computing totals.

**Appending rows**. A retry delivered events 2 and 3 after you already received 1 and 2.

- Append → 1 · 2 · 2 · 3. Appending preserves the full delivery log, including retries.
- Count distinct IDs → 1 · 2 · 3. Use a stable event ID to count each event once. A repeated payload alone is not proof of a retry.

`Frame.concat(shop, web)` appends rows in input order and preserves repeats. Use [the late upload example](/foldy/docs/examples/frame/concat.md) to rename fields before concatenation, then pick the latest revision of each receipt.

Column names must agree. Their order can differ. Concat performs no coercion. `Frame.check` can compare declared names before reading. For streams with unknown columns, an extra field can fail immediately. A missing field might only be discovered at the end of a nonempty stream. Declare optional fields in the schema when an entire batch may omit them.

## Compare deliveries

A **snapshot comparison** uses a key to identify the same record in two versions. Choose which fields count as a change. A new key and a vanished key are separate events.

**Comparing snapshots**. Queue A held 3 jobs yesterday and 4 today. Queue B closed. Queue C just opened.

- Compare names → −B · +C. An empty comparison list reports only keys that appeared or disappeared.
- Include sizes → A 3 → 4 · −B · +C. Keep the queue name as the key. A change in length is now visible on the same queue.

Return to the shelf after checking the price list. These are two complete stock counts, one before the delivery and one after it. Titles are unique here. [Try the change log](/foldy/docs/compare-snapshots.md) on another pair of tables.

[delivery.ts](/foldy/docs/examples/frame/delivery.md) calls `before.pipe(Frame.diff(after, { key: ["title"], compare: ["copies"] }))`. Orbit and Relay have `kind: "changed"`. Signals is `added` with `before: null`. Mono is `removed` with `after: null`. Dunes is unchanged and absent from the result.

Keys must be present and unique on both sides. A zero key works. A null key fails. An empty diff only promises equality on the selected fields. The error and service types of both inputs survive all three operations.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
