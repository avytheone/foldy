# Reactive queries with Effect Atom

A **reactive query** keeps a displayed answer in sync with its inputs. An atom holds a value that other computations can watch. Connect the filter to the query and arrange a refresh when a write changes the data.

**Reactive queries**. An error counter is on screen. What should trigger an update?

- Filter changed → Read a new parameter. The user chose another service. An atom that reads the selection depends on it.
- A ticket closed → Refresh the data. The filter stayed put. After a successful write, notify the queries watching this data key.

A slider changes the question. A delivery changes the data. Use Effect Atom for the first and Reactivity keys for the second. Both work with Foldy through the `effect/reactivity` entry point of Effect 4.2.1.

## Change a forecast without refitting

Move the visitor count or price. The model stays fixed while the application rebuilds a one-row schedule. Try 35 visitors at a price of 20, then raise the price to 22.

[Open the interactive example](/foldy/docs/reactivity/#demo-reactivity)

The estimate changes from **8.29** to **6.79**. These are associations in six fictional shifts. A price change in this model cannot establish how real customers would react.

The [complete scenario](/foldy/docs/examples/stats/what-if.md) supplies [Sales.Current](/foldy/docs/models.md) through `Layer.effect` once per mounted runtime. The atom reads the two controls with `get`, calls `Sales.predict(next)` and collects the plan. To serve an existing version, replace the training layer with one that decodes `Sales.Fitted`.

## Turn a parameter into a dependency

A small example needs only a frame. Opening the view shows Orbit and Relay. Moving the threshold from three to two leaves just Relay.

After [setup](/foldy/docs/start.md), save the program in the workspace root and run `bun atom.ts`.

```ts
import { Effect } from "effect"
import { Atom, AtomRegistry } from "effect/reactivity"
import { Frame } from "@foldy/frame"

const shelf = Frame.fromRows([{ title: "Orbit", copies: 2 }, { title: "Relay", copies: 1 }])
const below = Atom.make(3)
const app = Atom.runtime(Frame.local)
const low = app.atom(get => {
  const cutoff = get(below)
  return shelf.pipe(Frame.where($ => $.copies.lt(cutoff)), Frame.collect)
})

const demo = Effect.gen(function*() {
  yield* Atom.mount(low)
  const read = Atom.getResult(low, { suspendOnWaiting: true })
  const before = yield* read
  yield* Atom.set(below, 2)
  return { before, after: yield* read }
})
console.log(await Effect.runPromise(demo.pipe(Effect.scoped, Effect.provide(AtomRegistry.layer))))
```

Read `get(below)` while building the effect so Atom can track the dependency. Keep the atom definitions stable across renders. `Atom.mount` keeps the query active until the scope closes. `Atom.getResult` propagates typed errors. With `suspendOnWaiting: true` it waits for the current result even when a previous value is available.

In a UI, subscribe through the registry and handle initial, waiting, failure and success states. Changing a tracked input interrupts the previous interruptible effect. Check the waiting flag before presenting a cached value for a new selection. Unsubscribe when the view closes and dispose of any registry you created with `AtomRegistry.make()`.

## Refresh after a successful write

Use `Frame.fromEffect` for a source that reads the latest value on each execution. In [live-stock.ts](/foldy/docs/examples/frame/live-stock.md), `Atom.withReactivity(["shelf"])` attaches a key to the same query. The write uses `Reactivity.mutation(["shelf"])` inside an `app.fn` action. A successful delivery refreshes the list. A failed write leaves it alone.

Set the threshold to two, then receive five copies of Relay. The reorder list empties while the threshold stays at two. Raise it to seven to see both records again.

[Open the interactive example](/foldy/docs/reactivity/#demo-live-stock)

A background process can consume a queue directly. This example receives Relay on the first read and an empty list after delivery.

```ts
import { Effect, Queue, Ref } from "effect"
import { Reactivity } from "effect/reactivity"
import { Frame } from "@foldy/frame"

const demo = Effect.gen(function*() {
  const items = yield* Ref.make([{ title: "Relay", copies: 1 }])
  const low = Frame.fromEffect(Ref.get(items)).pipe(
    Frame.where($ => $.copies.lt(3)),
    Frame.collect,
  )
  const updates = yield* Reactivity.query(low, ["shelf"])
  const before = yield* Queue.take(updates)
  yield* Ref.set(items, [{ title: "Relay", copies: 6 }]).pipe(Reactivity.mutation(["shelf"]))
  return { before, after: yield* Queue.take(updates) }
})
console.log(await Effect.runPromise(demo.pipe(
  Effect.scoped, Effect.provide(Reactivity.layer), Effect.provide(Frame.local),
)))
```

Reads and writes must share a Reactivity service. Use `Reactivity.invalidate(["shelf"])` when a notification arrives from outside the application. Each refresh runs the query again. A key does not watch a file or database by itself. Limit large results and share a [snapshot](/foldy/docs/streams-and-snapshots.md) if several values must agree within one refresh.

[What to refresh when data changes](/foldy/docs/reactive-lifecycle.md) · [Train and restore a model](/foldy/docs/fit-and-save.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md)
