# Frame.check

`@foldy/frame` · function

Ask the selected executor whether it can prepare this plan. No rows are read and no source service is needed.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.check(plan)
plan.pipe(Frame.check)
```

Result `Effect.Effect<void, Frame.Failure, Frame.Executor>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
await Effect.runPromise(Frame.check(plan).pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ reads }))
```

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
await Effect.runPromise(plan.pipe(Frame.check, Effect.provide(Frame.local)))
console.log(JSON.stringify({ reads }))
```

### Expected output of either program

```json
{"reads":0}
```

## Behavior

Run with the same executor intended for the query. A missing file, a bad CSV record, duplicate join keys or an export restriction can surface later. Known invalid options and unsupported plan steps can fail now, including on an empty source.

## TypeScript

```ts
(input: Frame<object, unknown, unknown>): Result<void, never, never>
```

### Supporting types

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Other import paths

- `import type { check } from "@foldy/frame/adapter"` · `typeof check`

## See also

- [From a plan to a result](/foldy/docs/execution-model.md)

- [Run with a disconnected till](/foldy/docs/examples/frame/layers.md)
- [Allow a statistic, deny an export](/foldy/docs/examples/frame/executor-errors.md)

[`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.UnsupportedOperation`](/foldy/docs/reference/frame/Frame.UnsupportedOperation.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L17)
