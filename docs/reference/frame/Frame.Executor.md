# Frame.Executor

`@foldy/frame` · class

Effect service key used when a frame is checked or executed. Supply a layer at the application boundary.

```ts
import { Frame } from "@foldy/frame"
```

```text
Effect.provide(Frame.local)
Frame.Executor.useSync(base => Frame.Executor.of({ ...base }))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const measured = Layer.effect(Frame.Executor,
  Frame.Executor.useSync((base: Frame.ExecutorService) => Frame.Executor.of({
    ...base,
    execute: (plan, output) =>
      base.execute(plan, output).pipe(Effect.tap(() =>
        Effect.sync(() => { reads++ }))),
  })),
).pipe(Layer.provide(Frame.local))

const read = Frame.collect(Frame.fromRows([{ x: 1 }]))
await Effect.runPromise(read.pipe(Effect.provide(measured)))
console.log(JSON.stringify({ reads }))
```

Expected output

```json
{"reads":1}
```

## Behavior

Query construction and `Frame.explain` need no layer. `Frame.local` and `Polars.layerReadOnly` supply the same key with different capabilities. Inside `Effect.gen` read the current service using `yield* Frame.Executor`.

## TypeScript

Effect service key. Use `yield* Frame.Executor` inside `Effect.gen`.

### Other import paths

- `import type { Executor } from "@foldy/frame/adapter"` · `Executor`

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

- [Measure exported rows](/foldy/docs/examples/frame/executors.md)
- [Allow a statistic, deny an export](/foldy/docs/examples/frame/executor-errors.md)

[`Frame.ExecutorService`](/foldy/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.Executor.make`](/foldy/docs/reference/frame/Frame.Executor.make.md) · [`Frame.Executor.of`](/foldy/docs/reference/frame/Frame.Executor.of.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/executor.ts#L23)
