# Measure exported rows

Both runs return the same items. Only the decorated executor increments the counter, by two.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/executors.ts
```

When copying this program, include these files in the same folder.

- [shelf.ts](/foldy/docs/examples/frame/shelf.md)

[frame/examples/executors.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/executors.ts)

```ts
import { Effect, Layer, Ref } from "effect"
import { Frame } from "@foldy/frame"
import { lowStock } from "./shelf.ts"

// Build a decorator from the existing executor. Count rows returned by collect and preview.
const counted = (counter: Ref.Ref<number>) => Layer.effect(Frame.Executor, Frame.Executor.useSync(base => Frame.Executor.of({
  ...base,
  execute: (plan, output) => base.execute(plan, output).pipe(
    Effect.tap(rows => Ref.update(counter, n => n + rows.length)),
  ),
})))

const run = Effect.gen(function*() {
  const counter = yield* Ref.make(0)
  const instrumented = counted(counter).pipe(Layer.provide(Frame.local))
  const report = Frame.collect(lowStock(3))
  const plain = yield* report.pipe(Effect.provide(Frame.local))
  const measured = yield* report.pipe(Effect.provide(instrumented))
  return { plain, measured, countedRows: yield* Ref.get(counter) }
})

console.log(JSON.stringify(await Effect.runPromise(run), null, 2))
```

An adapter connects an external system to Foldy. If the system can supply rows, start with a source. If it can run a query plan itself, an executor can move work closer to the data and return a smaller result.

[Writing an adapter](/foldy/docs/adapters.md)

## API in this code

[`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.Executor.of`](/foldy/docs/reference/frame/Frame.Executor.of.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md)
