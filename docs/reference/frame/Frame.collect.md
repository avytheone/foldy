# Frame.collect

`@foldy/frame` · function

Describe an Effect that reads the entire result into a readonly array. Set `maxRows` to reject an unexpectedly large result.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.collect(plan)
Frame.collect(plan, { maxRows: 100 })
plan.pipe(Frame.collect({ maxRows: 100 }))
plan.pipe(Frame.collect)
```

Result `Effect.Effect<ReadonlyArray<A>, E | Frame.Failure, R | Frame.Executor>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ id: 1 }, { id: 2 }])
const read = (options: Frame.CollectOptions) =>
  Frame.collect(plan, options).pipe(
    Effect.catchTag("OutputLimitExceeded", (e: Frame.OutputLimitExceeded) =>
      Effect.succeed({ overflow: e.maxRows })),
  )
const both = Effect.all([read({ maxRows: 2 }), read({ maxRows: 1 })])
const results = await Effect.runPromise(
  both.pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify(results))
```

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromRows([{ id: 1 }, { id: 2 }])
const read = (options: Frame.CollectOptions) =>
  plan.pipe(
    Frame.collect(options),
    Effect.catchTag("OutputLimitExceeded", (e: Frame.OutputLimitExceeded) =>
      Effect.succeed({ overflow: e.maxRows })),
  )
const both = Effect.all([read({ maxRows: 2 }), read({ maxRows: 1 })])
const results = await Effect.runPromise(
  both.pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify(results))
```

### Expected output of either program

```json
[[{"id":1},{"id":2}],{"overflow":1}]
```

## From a plan to an Effect

For `Frame<A, E, R>` the success value is `ReadonlyArray<A>`. An empty result yields `[]`. No row or cell is dropped because it contains `null` or `undefined`. Use `Frame.requireValues` before collecting if missing cells should exclude rows.

Calling `collect` does no I/O. Running the Effect validates the plan and performs the read. Source failures `E` remain possible alongside `Frame.Failure` (called `FrameError` in the signature). Supply source services `R` and an executor. Choose `Frame.local` for arrays, effects and streams, or `Polars.layerReadOnly` for supported Parquet plans. A file path read with `Source.csv` also requires a file system.

## A ceiling or a preview?

Omit `maxRows` to accept the full result without a Foldy row cap. Supply a nonnegative safe integer, including zero. Invalid bounds fail with `Frame.InvalidPlan`. Exactly `maxRows` rows succeed. An extra output row gives `Frame.OutputLimitExceeded` with the requested ceiling and no partial array. The example turns that failure into a tagged result.

`Frame.preview(plan, { rows: 2 })` requests a prefix. `Frame.limit(2)` changes the plan seen by later operations. A collect ceiling checks the output and may have to read further. A malformed third data row in a CSV file can therefore fail a two-row collect before overflow is known. Sorting and joins can still require the whole input.

## Repeated reads

Running the same Effect twice can read the source twice. With `Frame.local`, finish both calculations inside `Frame.withMaterialized` to share the rows. Polars does not support this operation. A readonly array gives compile-time protection only. Treat the original objects as immutable.

## TypeScript

```ts
<Args extends CollectArgs>(...args: Args): Collected<Args>
```

### Supporting types

```ts
type CollectArgs = [
    self: Frame<object, unknown, unknown>,
    options?: CollectOptions
] | [
    options?: CollectOptions
];
```

```ts
type Collected<Args extends CollectArgs> = Args[0] extends Frame<infer A, infer E, infer R> ? Rows<A, E, R> : <A extends object, E, R>(self: Frame<A, E, R>) => Rows<A, E, R>;
```

```ts
type Rows<A, E, R> = Result<ReadonlyArray<A>, E, R>;
```

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Other import paths

- `import type { collect } from "@foldy/frame/adapter"` · `typeof collect`

## See also

- [Process a large input incrementally](/foldy/docs/large-inputs.md)

- [Which records are running low?](/foldy/docs/examples/frame/shelf.md)
- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [Catch a missing price](/foldy/docs/examples/frame/join.md)

[`Frame.CollectOptions`](/foldy/docs/reference/frame/Frame.CollectOptions.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.limit`](/foldy/docs/reference/frame/Frame.limit.md) · [`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.OutputLimitExceeded`](/foldy/docs/reference/frame/Frame.OutputLimitExceeded.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L36)
