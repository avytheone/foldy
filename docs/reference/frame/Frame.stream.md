# Frame.stream

`@foldy/frame` · function

Expose the result as an Effect Stream. Subscribe to acquire resources and start reading.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.stream(plan)
plan.pipe(Frame.stream)
```

Result `Stream.Stream<A, E | Frame.Failure, R | Frame.Executor>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromStream(Stream.make({ n: 2 }, { n: 5 }, { n: 8 }))
const read = Frame.stream(plan).pipe(
  Stream.take(2),
  Stream.map(row => row.n),
  Stream.runCollect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### In a pipe

```ts
import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"

const plan = Frame.fromStream(Stream.make({ n: 2 }, { n: 5 }, { n: 8 }))
const read = plan.pipe(
  Frame.stream,
  Stream.take(2),
  Stream.map(row => row.n),
  Stream.runCollect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[2,5]
```

## One read per subscription

The stream emits rows of type `A` in result order. It retains null and undefined cells. An empty plan result completes without emitting elements. Provide the executor and the source’s `R` when running the stream. Each subscription may reopen the source, so a second read may differ.

Consumers can receive rows before a later source error `E` or `Frame.Failure`. If a partial write would be harmful, stage it and commit only after successful completion. Use `Frame.run` when the consumer is an Effect sink.

## Limits and failures

A local filter over `Frame.fromStream` can emit rows incrementally. A sort or window still needs the input in memory. `Stream.take` limits downstream consumption, but decoding can happen in chunks. Polars has no row streaming operation and reports `Frame.UnsupportedOperation`.

## TypeScript

```ts
<A extends object, E, R>(input: Frame<A, E, R>): Stream.Stream<A, E | FrameError, R | Executor>
```

### Other import paths

- `import type { stream } from "@foldy/frame/adapter"` · `typeof stream`

## See also

- [Process a large input incrementally](/foldy/docs/large-inputs.md)

- [A bad receipt after two good ones](/foldy/docs/examples/frame/stream.md)

[`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L54)
