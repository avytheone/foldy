# Refresh a live stock list

A threshold of two leaves just Relay. Recording a delivery invalidates the shelf query and the list clears.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/live-stock.ts
```

[frame/examples/live-stock.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/live-stock.ts)

```ts
import { Effect, Ref } from "effect"
import { Atom, AtomRegistry, Reactivity } from "effect/reactivity"
import { Frame } from "@foldy/frame"

export const opening = [{ title: "Orbit", copies: 2 }, { title: "Relay", copies: 1 }]

// A Ref stands in for a mutable store. Reads and writes share the same runtime.
export const inventory = Effect.gen(function*() {
  const items = yield* Ref.make(opening)
  const shelf = Frame.fromEffect(Ref.get(items))
  const app = Atom.runtime(Frame.local)
  const below = Atom.make(3)
  const low = app.atom(get => {
    const cutoff = get(below)
    return shelf.pipe(Frame.where($ => $.copies.lt(cutoff)), Frame.collect)
  }).pipe(Atom.withReactivity(["shelf"]))

  const restock = app.fn<string>()(title =>
    Ref.updateAndGet(items, rows => rows.map(row =>
      row.title === title ? { ...row, copies: row.copies + 5 } : row,
    )).pipe(Reactivity.mutation(["shelf"])),
  )
  return { below, low, restock }
})

if (import.meta.main) {
  const demo = Effect.gen(function*() {
    const { below, low, restock } = yield* inventory
    yield* Atom.mount(low)
    const read = Atom.getResult(low, { suspendOnWaiting: true })
    const before = yield* read
    yield* Atom.set(below, 2)
    const filtered = yield* read
    yield* Atom.set(restock, "Relay")
    yield* Atom.getResult(restock, { suspendOnWaiting: true })
    return { before, filtered, delivered: yield* read }
  })
  console.log(await Effect.runPromise(demo.pipe(Effect.scoped, Effect.provide(AtomRegistry.layer))))
}
```

A reactive query keeps a displayed answer in sync with its inputs. An atom holds a value that other computations can watch. Connect the filter to the query and arrange a refresh when a write changes the data.

[Reactive queries with Effect Atom](/foldy/docs/reactivity.md)

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md)
