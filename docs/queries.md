# Rows and expressions

Decide which rows to keep and which fields to show. A **filter** handles the first question. A **projection** builds the result columns. Keep any fields needed for filtering until the filter has run.

**Filtering and projection**. A status page reads the host, HTTP code and token from a log. The hosts returned 200 and 503.

- Keep errors → 1 row, 3 fields. A filter removes successful requests. The token is still in the remaining row.
- Only show hosts in error → 1 row, 1 field. Filter by code first, then select just the host. The token stays out of the report.

A customer asks which records they can take home today. Some stock counts are missing, another title is a test pressing, and the catalog contains more fields than a price tag needs.

## Filter the shelf

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const catalog = Frame.fromRows([
  { title: "Orbit", copies: 2, cents: 1400 },
  { title: "Relay", copies: null, cents: 1200 },
  { title: "Demo", copies: 1, cents: 200 },
])

const tags = catalog.pipe(
  Frame.requireValues("copies"),
  Frame.where($ => $.copies.gt(0).and($.title.isIn(["Demo"]).eq(false))),
  Frame.orderBy($ => [$.title.asc()]),
  Frame.select($ => ({ album: $.title, stock: $.copies })),
)
console.log(await Effect.runPromise(Frame.collect(tags).pipe(Effect.provide(Frame.local))))
```

Only `{ album: "Orbit", stock: 2 }` remains. `requireValues` removes rows with a missing, `undefined` or `null` value in any named field and narrows those fields in TypeScript. Zero survives that step. The next predicate checks for a positive count.

## Think in columns

A builder such as `$ => $.copies.gt(0)` runs as you **build** the query. It describes a comparison for the executor. Put a plain JavaScript threshold on the right, or use another column from the same step. A call to `Date.now()` here captures the time of construction.

| Write | Meaning |
| --- | --- |
| `$.copies.gte(2)` | Two or more. Other comparisons are `gt`, `lt`, `lte` and `eq`. |
| `$.copies.gt(0).and($.cents.lt(1500))` | Both conditions must hold. Use `or` for either. |
| `$.label.isNull()` | Test for a missing label. Use `isNotNull()` to require a known value in a predicate. |
| `$.label.fillNull("Unknown")` | Provide a display value without losing the row. |
| `Frame.ifElse($.copies.gt(0), "yes", "no")` | Build a conditional expression. |

`Frame.where` keeps only `true`. When a comparison is unknown, `.eq(false)` also leaves it unknown. To keep unknowns, say so explicitly, for example `$.label.isNull().or($.label.eq("Arc"))`. A membership list passed to `isIn` contains literal values, never column expressions.

`Frame.select` names the entire output. `Frame.derive` keeps the other columns and can replace a same-named field. Sibling expressions see the input fields, so use another step to reference a new field. Most transforms work both as `Frame.where(catalog, predicate)` and `catalog.pipe(Frame.where(predicate))`.

## Reuse a store policy

A named filter describes the minimum columns its predicate needs. Its schemas constrain types. Decode incoming records at the source.

```ts
import { Schema } from "effect"
import { Frame } from "@foldy/frame"

class Available extends Frame.Filter("side-b/Available", {
  requires: { copies: Schema.NullOr(Schema.Number) },
  where: $ => $.copies.gt(0),
}) {}

const inStock = Frame.where(Available)
const books = Frame.fromRows([{ isbn: "A", copies: 2 }]).pipe(inStock)
const records = Frame.fromRows([{ title: "Relay", copies: 1 }]).pipe(inStock)
console.log(Frame.explain(records))
```

Both frames preserve their extra fields. The name appears in the plan. [Run the catalog example](/foldy/docs/examples/frame/catalog.md) to combine a named filter with a display fallback.

To reuse a condition across calculations, try [field optics and selections](/foldy/docs/optics.md). A rule such as `Selection.where(Offer, $ => $.copies.gt(100)).select(price)` picks prices by stock level. Pass it to `Frame.select` to read them or `Frame.update` to change them while keeping every row.

## Pick rows by label or position

A **label** travels with a row. A **position** counts from the start or end of the current ordering. Look up a ticket by its ID to follow the same ticket. Ask for the first row to follow whoever is next in line.

**Labels and positions**. The queue B, A, C has just been sorted alphabetically. Which job do you get now?

- Position 0 → Job A. The first job changed after sorting. Use a position when order matters.
- ID B → Job B. The ID stays with the job. If the ID occurs twice, a lookup can return two rows.

In [indexing.ts](/foldy/docs/examples/frame/indexing.md), `Frame.indexBy("title").loc(["Mono", "Relay", "Mono"])` requests three labels in that order. A repeated label repeats **all** its matches. A missing label fails the request. For editions, use `Frame.indexBy("title", "year").loc([["Mono", 2024]])`. The index describes lookup keys without creating a physical database index.

Positions start at zero. `Frame.slice(1, 3)` takes positions 1 and 2, clipping out-of-range bounds. `Frame.takeAt([-1, 0, -1])` requests the last, first and last rows, and fails if a position is missing. Sort with a unique tie-breaker before relying on position.

## Remove repeats

`Frame.distinct("title")` returns one column of unique titles. `Frame.distinct()` compares whole rows. To keep a complete receipt after a correction, order revisions and use `Frame.dropDuplicates({ by: ["id"], keep: "last" })`. The default keeps the first row in the current order. [Try the late upload](/foldy/docs/examples/frame/concat.md).

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`expr.and`](/foldy/docs/reference/frame/expr.and.md) · [`expr.isIn`](/foldy/docs/reference/frame/expr.isIn.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md)
