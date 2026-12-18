# Change a forecast without refitting

One model predicts 6.04, 8.29 and 6.79 sales as Atom updates the visitor count and then the price.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/what-if.ts
```

When copying this program, include these files in the same folder.

- [sales.ts](/foldy/docs/examples/stats/sales.md)

[stats/examples/what-if.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/what-if.ts)

```ts
import { Effect, Layer } from "effect"
import { Atom, AtomRegistry } from "effect/reactivity"
import { Frame } from "@foldy/frame"
import { Sales, sales } from "./sales.ts"

// Fit when the runtime starts. Only the schedule changes while the view is mounted.
export function scenario(history = sales) {
  const active = Layer.effect(Sales.Current, Sales.fit(history)).pipe(Layer.provideMerge(Frame.local))
  const app = Atom.runtime(active)

  const shift = Atom.make({ visitors: 25, price: 20 })
  const forecast = app.atom(get => {
    const next = Frame.fromRows([get(shift)])
    return Sales.predict(next).pipe(
      Effect.flatMap(Frame.collect),
    )
  })

  return { shift, forecast }
}

if (import.meta.main) {
  const { shift, forecast } = scenario()
  const read = Atom.getResult(forecast, { suspendOnWaiting: true })
  const compare = Effect.gen(function*() {
    yield* Atom.mount(forecast)
    const early = yield* read
    yield* Atom.set(shift, { visitors: 35, price: 20 })
    const late = yield* read
    yield* Atom.set(shift, { visitors: 35, price: 22 })
    return [...early, ...late, ...(yield* read)]
  })
  console.table(await Effect.runPromise(compare.pipe(Effect.scoped, Effect.provide(AtomRegistry.layer))))
}
```

A reactive query keeps a displayed answer in sync with its inputs. An atom holds a value that other computations can watch. Connect the filter to the query and arrange a refresh when a write changes the data.

[Reactive queries with Effect Atom](/foldy/docs/reactivity.md)

## API in this code

[`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md)
