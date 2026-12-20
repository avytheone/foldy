# Frame.Executor.make

`@foldy/frame` · function

Build an executor from required `check` and `execute` methods. Omitted `stream`, `write`, `materialize` and `quantile` fail with `Frame.UnsupportedOperation` when requested.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.Executor.make({ check, execute })
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

const policy = Frame.Executor.make({
  check: () => Effect.void,
  execute: () => Effect.fail(new Frame.ExportDenied({ message: "private" })),
})
const read = Frame.collect(Frame.fromRows([{ x: 1 }])).pipe(
  Effect.flip,
  Effect.provide(Layer.succeed(Frame.Executor, policy)),
)
console.log(JSON.stringify((await Effect.runPromise(read))._tag))
```

Expected output

```json
"ExportDenied"
```

## Behavior

When implementing a backend, preserve the `E` and `R` of each input plan. Capture backend dependencies in the layer. Unsupported operations should fail explicitly. The same plan may pass `check` and still fail on data, physical types or export policy.

## TypeScript

```ts
(operations: Operations): ExecutorService
```

### Supporting types

```ts
type Operations = Pick<ExecutorService, RequiredOperations> & Partial<Omit<ExecutorService, RequiredOperations>>;
```

```ts
type RequiredOperations = "check" | "execute";
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

- [Allow a statistic, deny an export](/foldy/docs/examples/frame/executor-errors.md)

[`Frame.Executor.of`](/foldy/docs/reference/frame/Frame.Executor.of.md) · [`Frame.ExecutorService`](/foldy/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.UnsupportedOperation`](/foldy/docs/reference/frame/Frame.UnsupportedOperation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/executor.ts#L25)
