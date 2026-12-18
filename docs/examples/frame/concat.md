# Reconcile a late upload

The second revision replaces receipt 22. Check that the final rows contain three receipts and two copies of Orbit.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/concat.ts
```

[frame/examples/concat.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/concat.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const till = Frame.fromRows([
  { id: 21, revision: 1, title: "Relay", units: 2 },
  { id: 22, revision: 1, title: "Orbit", units: 1 },
])

// The till was offline. The export repeats order 22 with a corrected quantity.
const upload = Frame.fromRows([
  { receipt: 22, version: 2, album: "Orbit", count: 2 },
  { receipt: 23, version: 1, album: "Dunes", count: 1 },
]).pipe(Frame.select($ => ({
  id: $.receipt, revision: $.version, title: $.album, units: $.count,
})))

const sales = Frame.concat(till, upload).pipe(
  Frame.orderBy($ => [$.revision.asc(), $.id.asc()]),
  Frame.dropDuplicates({ by: ["id"], keep: "last" }),
  Frame.orderBy($ => [$.id.asc()]),
)

console.table(await Effect.runPromise(Frame.collect(sales).pipe(Effect.provide(Frame.local))))
```

Concatenation stacks batches with the same columns. It’s a good way to read a month of daily exports. If one batch overlaps another, decide what counts as a duplicate before computing totals.

[Join, concat and diff](/foldy/docs/combine.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.concat`](/foldy/docs/reference/frame/Frame.concat.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.dropDuplicates`](/foldy/docs/reference/frame/Frame.dropDuplicates.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
