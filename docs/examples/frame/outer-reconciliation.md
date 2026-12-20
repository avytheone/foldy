# What did the count miss?

Keep D with zero listed copies and O with four unexpected copies. The two missing codes stay on separate lines.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/outer-reconciliation.ts
```

[frame/examples/outer-reconciliation.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/outer-reconciliation.ts)

```ts
import { Frame } from "@foldy/frame"
import { Effect } from "effect"

export interface Stock {
  readonly sku: string | null
  readonly units: number
}

// Each source promises one row per known SKU. Declare the names even on empty input.
export function reconcile<LE, LR, RE, RR>(list: Frame<Stock, LE, LR>, counts: Frame<Stock, RE, RR>) {
  const left = list.pipe(Frame.select($ => ({ sku: $.sku, listed: $.units })))
  const right = counts.pipe(Frame.select($ => ({ sku: $.sku, counted: $.units })))
  const listed = left.pipe(Frame.join(right, { on: ["sku"], how: "left", cardinality: "one-to-one" }))
  const extra = right.pipe(
    Frame.join(left, { on: ["sku"], how: "anti", cardinality: "one-to-one" }),
    Frame.select($ => ({ sku: $.sku, listed: Frame.literal(null), counted: $.counted })),
  )
  return Frame.concat(listed, extra)
}

// The two branches reuse both snapshots. No plan leaves the scopes.
export function compareOnce<LE, LR, RE, RR>(list: Frame<Stock, LE, LR>, counts: Frame<Stock, RE, RR>) {
  return Frame.withMaterialized(list, a =>
    Frame.withMaterialized(counts, b => Frame.collect(reconcile(a, b))))
}

if (import.meta.main) {
  const list = Frame.fromRows([{ sku: "R", units: 2 }, { sku: "D", units: 0 }, { sku: null, units: 7 }])
  const counts = Frame.fromRows([{ sku: "O", units: 4 }, { sku: "R", units: 1 }, { sku: null, units: 8 }])
  const program = compareOnce(list, counts).pipe(Effect.provide(Frame.local))
  console.log(JSON.stringify(await Effect.runPromise(program), null, 2))
}
```

A full outer join keeps matched pairs and every unmatched row from either input. For a key found on just one side, the other side contributes missing values. A count of zero is a measurement. A missing count means nobody supplied one.

[Reconcile both sides of a stock count](/foldy/docs/outer-reconciliation.md)

## API in this code

[`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.join`](/foldy/docs/reference/frame/Frame.join.md) · [`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`Frame.concat`](/foldy/docs/reference/frame/Frame.concat.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
