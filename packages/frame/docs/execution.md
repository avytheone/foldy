# Plans and snapshots

A **plan** records the work to do. Running it twice may read the source twice. If a count and a list must agree, keep a **snapshot** of the rows and run both calculations on it. That consistency costs memory.

<!-- idea:snapshot -->

The closing report lists one receipt for two records. Its total says four. The till accepted a second sale between two reads of the same query.

## Separate construction from execution

Building a frame stores a plan. Running it can open a file, call a service or subscribe to a stream. Reusing the frame repeats that work. [Run the changing till](../examples/snapshot.ts) to see the difference.

<!-- interactive -->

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

Sharing a [Layer](layers.md) reuses the service instance within a dependency graph. A snapshot shares the data returned by a read.

[Why a record shop? Introduction to the Side B course](side-b.md)
