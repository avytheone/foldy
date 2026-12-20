# Frame.ExecutorService

`@foldy/frame` · type

The complete backend protocol. `check` prepares, `execute` collects or previews, `stream` returns rows, `write` exports, `quantile` evaluates a series and `materialize` owns a scoped snapshot.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.ExecutorService`

## TypeScript

```ts
interface ExecutorService {
    readonly check: <E, R>(plan: Plan<E, R>) => Effect.Effect<void, FrameError>;
    readonly execute: <E, R>(plan: Plan<E, R>, output: Output) => Effect.Effect<ReadonlyArray<object>, E | FrameError, R>;
    readonly write: <E, R>(plan: Plan<E, R>, target: Target) => Effect.Effect<void, E | FrameError, R>;
    readonly stream: <E, R>(plan: Plan<E, R>) => Stream.Stream<object, E | FrameError, R>;
    readonly quantile: <E, R>(plan: SeriesPlan<number | null, E, R>, spec: QuantileSpec) => Effect.Effect<number | null, E | FrameError, R>;
    readonly materialize: <E, R>(plan: Plan<E, R>) => Effect.Effect<MaterializedPlan, E | FrameError, R | Scope.Scope>;
}
```

- [`Frame.ExecutorService.check`](/foldy/docs/reference/frame/Frame.ExecutorService/#member-check) — Check plan structure and supported operations without opening the source. A valid plan can still fail on data or export policy. [Example](/foldy/docs/reference/frame/Frame.check.md)
- [`Frame.ExecutorService.execute`](/foldy/docs/reference/frame/Frame.ExecutorService/#member-execute) — Return rows to `Frame.collect` or `Frame.preview`. A preview may stop at its length. An exceeded collection limit must fail with `Frame.OutputLimitExceeded`.
- [`Frame.ExecutorService.stream`](/foldy/docs/reference/frame/Frame.ExecutorService/#member-stream) — Yield rows for `Frame.stream` or `Frame.run`. Propagate source failures and release resources even on early termination. Optional in `Frame.Executor.make`. [Example](/foldy/docs/reference/frame/Frame.stream.md)
- [`Frame.ExecutorService.write`](/foldy/docs/reference/frame/Frame.ExecutorService/#member-write) — Execute a supported native export. Validate the target and permissions before reading the plan. Optional in `Frame.Executor.make`. [Example](/foldy/docs/reference/frame/Frame.write.md)
- [`Frame.ExecutorService.quantile`](/foldy/docs/reference/frame/Frame.ExecutorService/#member-quantile) — Reduce a numeric series to one value. A series with no known observations gives `null`. Optional in `Frame.Executor.make`. [Example](/foldy/docs/reference/frame/Frame.quantile.md)
- [`Frame.ExecutorService.materialize`](/foldy/docs/reference/frame/Frame.ExecutorService/#member-materialize) — Own the stored table for the duration of the supplied scope. Later reads must report `Frame.ExpiredMaterialization`. Optional in `Frame.Executor.make`. [Example](/foldy/docs/reference/frame/Frame.materialize.md)

### Other import paths

- `import type { ExecutorService } from "@foldy/frame/adapter"` · `ExecutorService`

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

When implementing a backend, preserve the `E` and `R` of each input plan. Capture backend dependencies in the layer. Unsupported operations should fail explicitly. The same plan may pass `check` and still fail on data, physical types or export policy.

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Frame.Executor.make`](/foldy/docs/reference/frame/Frame.Executor.make.md) · [`Frame.Executor.of`](/foldy/docs/reference/frame/Frame.Executor.of.md) · [`Plan`](/foldy/docs/reference/frame/adapter/Plan.md) · [`Output`](/foldy/docs/reference/frame/adapter/Output.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Target`](/foldy/docs/reference/frame/Frame.Target.md) · [`SeriesPlan`](/foldy/docs/reference/frame/adapter/SeriesPlan.md) · [`QuantileSpec`](/foldy/docs/reference/frame/adapter/QuantileSpec.md) · [`MaterializedPlan`](/foldy/docs/reference/frame/adapter/MaterializedPlan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/executor.ts#L8)
