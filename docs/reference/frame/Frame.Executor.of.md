# Frame.Executor.of

`@foldy/frame` · function

Type-check a complete executor implementation using Effect’s service helper. Every method must already exist.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.Executor.of({ ...base, execute })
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

Returns the supplied implementation. Use this when decorating a service to keep all its capabilities. Use `Frame.Executor.make` if you need unsupported-operation defaults.

When implementing a backend, preserve the `E` and `R` of each input plan. Capture backend dependencies in the layer. Unsupported operations should fail explicitly. The same plan may pass `check` and still fail on data, physical types or export policy.

## TypeScript

```ts
(this: void, self: ExecutorService): ExecutorService
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

- [Measure exported rows](/foldy/docs/examples/frame/executors.md)

[`Frame.Executor.make`](/foldy/docs/reference/frame/Frame.Executor.make.md) · [`Frame.ExecutorService`](/foldy/docs/reference/frame/Frame.ExecutorService.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/executor.ts#L23)
