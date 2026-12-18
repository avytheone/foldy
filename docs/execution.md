# Plans and snapshots

A **plan** records the work to do. Running it twice may read the source twice. If a count and a list must agree, keep a **snapshot** of the rows and run both calculations on it. That consistency costs memory.

**Plans and snapshots**. An upload finishes between counting files and listing them. There were 9 files.

- Read twice → 9 counted · 10 listed. One query plan can observe two versions of the same source.
- Share a snapshot → 9 counted · 9 listed. Keep the first result in memory for both operations. New arrivals can wait for the next report.

The closing report lists one receipt for two records. Its total says four. The till accepted a second sale between two reads of the same query.

## Separate construction from execution

Building a frame stores a plan. Running it can open a file, call a service or subscribe to a stream. Reusing the frame repeats that work. [Run the changing till](/foldy/docs/examples/frame/snapshot.md) to see the difference.

[Open the interactive example](/foldy/docs/execution/#demo-execution)

## Inspect the plan without reading

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Stock = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const input = Effect.sync(() => {
  console.log("Reading the till")
  return [{ title: "Orbit", copies: 2 }]
})
const plan = Frame.fromEffect(input, { schema: Stock }).pipe(
  Frame.where($ => $.copies.lt(3)),
)

console.log(Frame.explain(plan))
const program = Effect.gen(function*() {
  yield* Frame.check(plan)
  return yield* Frame.collect(plan)
})
console.log(await Effect.runPromise(program.pipe(Effect.provide(Frame.local))))
```

You see `Reading the till` once. `Frame.explain` returns a plain `Frame.PlanView` synchronously. Follow `root` through `nodes` and `inputs` to trace a field. `fields` lists known columns. A schema-free array may show none because introspection doesn’t sample records. `requires` lists operations. Node IDs are local to this view.

`Frame.check` asks the chosen executor to validate the plan. It needs no source or decoder services. It can catch a missing declared field or unsupported operation. Duplicate keys, file availability and permission to export need separate checks at execution. The executor validates the plan again when running it, so a separate check is optional.

## Read once and answer twice

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const sales = Frame.fromRows([{ id: 1, units: 2 }, { id: 2, units: 3 }])
const report = Frame.withMaterialized(sales, snapshot => Effect.all({
  receipts: Frame.collect(snapshot),
  totals: snapshot.pipe(
    Frame.summarize($ => ({ units: Frame.sum($.units) })),
    Frame.collect,
  ),
}))
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`withMaterialized` reads the full input, shares a snapshot and releases it on success, failure or interruption. Return the finished results. Reading the snapshot after release gives `ExpiredMaterialization`. For a scope you already own, use `const snapshot = yield* Frame.materialize(plan)` inside `Effect.scoped`.

## Budget for the snapshot

The local executor keeps the rows in memory. Filter early when it preserves your question. Treat row objects and their nested values as immutable. A snapshot fixes the set of rows without deep-cloning every object. Two snapshots of separate sources cannot guarantee the same instant across files. Use versioned inputs or a transaction if you need that.

Sharing a [Layer](/foldy/docs/layers.md) reuses the service instance within a dependency graph. A snapshot shares the data returned by a read.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## Your decision

The preview contains two receipts. The total counts three. The till acquired one more receipt between the reads. How can you tell a real discrepancy from a timing issue?

First check the preview limit. Then run both queries inside one Frame.withMaterialized callback on the same input. Compare a full count with the total on that snapshot. Record the input revision. A shared executor alone permits two reads.

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md)
