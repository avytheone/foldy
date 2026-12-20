# Frame.materialize

`@foldy/frame` · function

Read once into a snapshot owned by the caller’s Effect scope. Finish dependent reads before that scope closes.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.materialize(plan)
plan.pipe(Frame.materialize)
```

Result `Effect.Effect<Frame.Materialized<A>, E | Frame.Failure, R | Frame.Executor | Scope.Scope>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }])
const report = Effect.gen(function* () {
  const view = yield* Frame.materialize(data)
  return yield* Frame.collect(view)
})
const read = report.pipe(Effect.scoped, Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 1 }])
const report = Effect.gen(function* () {
  const view = yield* data.pipe(Frame.materialize)
  return yield* Frame.collect(view)
})
const read = report.pipe(Effect.scoped, Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"x":1}]
```

## Behavior

Use `Effect.scoped` around both creation and use. Even an empty snapshot has a lifetime. A leaked snapshot gives `Frame.ExpiredMaterialization` on read. `Frame.withMaterialized` supplies the scope if one callback can own the work.

`Frame.local` keeps the entire result in memory, retaining missing values and exact arithmetic. Objects can still be shared with the source. Polars rejects materialization.

## TypeScript

```ts
<A extends object, E, R>(input: Frame<A, E, R>): Effect<Materialized<A>, FrameError | E, Executor | R | Scope>
```

### Other import paths

- `import type { materialize } from "@foldy/frame/adapter"` · `typeof materialize`

## See also

- [Streams and snapshots](/foldy/docs/streams-and-snapshots.md)

- [Allow a statistic, deny an export](/foldy/docs/examples/frame/executor-errors.md)

[`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.Materialized`](/foldy/docs/reference/frame/Frame.Materialized.md) · [`Frame.ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L77)
