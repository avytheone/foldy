# Which sales have a catalog entry?

Two sales match the same code. A second entry for that code adds no sales. IDs 13 and 14 need attention.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/filter-joins.ts
```

[frame/examples/filter-joins.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/filter-joins.ts)

```ts
import { Frame } from "@foldy/frame"
import { Effect } from "effect"

// Two sales of the same item, and two catalog entries for that item.
// Only the existence of a match matters. The catalog ID stays on the right.
const sales = Frame.fromRows([
  { id: 11, sku: 1 }, { id: 12, sku: 1 },
  { id: 13, sku: 2 }, { id: 14, sku: null },
])
const entries = Frame.fromRows([
  { id: "A", sku: 1 }, { id: "B", sku: 1 }, { id: "C", sku: null },
])

const query = Effect.gen(function*() {
  const semi = yield* sales.pipe(
    Frame.join(entries, { on: ["sku"], how: "semi", cardinality: "many-to-many" }),
    Frame.collect,
  )
  const anti = yield* Frame.collect(Frame.join(sales, entries, {
    on: ["sku"], how: "anti", cardinality: "many-to-many",
  }))
  return { semi: semi.map(row => row.sku), anti: anti.map(row => row.sku), unmatchedIds: anti.map(row => row.id) }
})

console.log(JSON.stringify(await Effect.runPromise(query.pipe(Effect.provide(Frame.local))), null, 2))
```

A filtering join keeps each left row at most once. Use semi to keep rows with a match, or anti for those with no match. The output follows the left input order and contains only its fields.

[Join, concat and diff](/foldy/docs/combine.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
