# Frame.withMaterialized

`@foldy/frame` · function

Read a plan once, use the same snapshot in several calculations and release it when the callback’s Effect finishes.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.withMaterialized(plan, use)
plan.pipe(Frame.withMaterialized(use))
```

Result `Effect.Effect<B, E | E2 | Frame.Failure, Exclude<R | R2, Scope.Scope> | Frame.Executor>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
const summarize = (snapshot: Frame.Materialized<{ n: number }>) => Effect.all([
  Frame.collect(snapshot),
  Frame.preview(snapshot, { rows: 1 }),
])
const report = Frame.withMaterialized(plan, summarize)
const rows = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ rows, reads }))
```

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
const summarize = (snapshot: Frame.Materialized<{ n: number }>) => Effect.all([
  Frame.collect(snapshot),
  Frame.preview(snapshot, { rows: 1 }),
])
const report = plan.pipe(Frame.withMaterialized(summarize))
const rows = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ rows, reads }))
```

### Expected output of either program

```json
{"rows":[[{"n":1}],[{"n":1}]],"reads":1}
```

## What can leave the scope?

`use` receives `Frame.Materialized<A>`. The original source errors and services have been handled by the read. The snapshot can feed ordinary transformations and reads. Return computed data `B`. Returning a lazy plan or an unconsumed stream that refers to the snapshot will lead to `Frame.ExpiredMaterialization` on a later read.

The helper provides `Scope` and combines source `E, R` with callback `E2, R2`. Cleanup runs on success, failure and interruption. If the read fails the callback does not run. Running the outer Effect again creates a fresh snapshot.

## Limits and failures

`Frame.local` stores the entire result in memory, including missing cells. It owns the array but can share the original objects. Treat them as immutable. Even an empty snapshot can be queried. Use `Frame.materialize` for a caller-owned scope. Polars rejects materialization.

## TypeScript

Overload 1

```ts
<A extends object, B, E2, R2>(use: (snapshot: Frame.Materialized<A>) => Effect.Effect<B, E2, R2>): <E, R>(self: Frame<A, E, R>) => Result<B, E | E2, Exclude<R | R2, Scope.Scope>>
```

Overload 2

```ts
<A extends object, E, R, B, E2, R2>(self: Frame<A, E, R>, use: (snapshot: Frame.Materialized<A>) => Effect.Effect<B, E2, R2>): Result<B, E | E2, Exclude<R | R2, Scope.Scope>>
```

### Supporting types

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Other import paths

- `import type { withMaterialized } from "@foldy/frame/adapter"` · `typeof withMaterialized`

## See also

- [Streams and snapshots](/foldy/docs/streams-and-snapshots.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What did the count miss?](/foldy/docs/examples/frame/outer-reconciliation.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)

[`Frame.materialize`](/foldy/docs/reference/frame/Frame.materialize.md) · [`Frame.Materialized`](/foldy/docs/reference/frame/Frame.Materialized.md) · [`Frame.ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L85)
