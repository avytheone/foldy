# Frame.run

`@foldy/frame` · function

Consume the row stream using an Effect sink. The sink determines the success value and may stop early.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.run(plan, sink)
plan.pipe(Frame.run(sink))
```

Result `Effect.Effect<B, E | E2 | Frame.Failure, R | R2 | Frame.Executor>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect, Sink } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const result = data.pipe(
  Frame.run(Sink.take<Frame.Row<typeof data>>(1)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))
```

### Direct call

```ts
import { Effect, Sink } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const result = Frame.run(data, Sink.take<Frame.Row<typeof data>>(1)).pipe(
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))
```

### Expected output of either program

```json
[{"n":1}]
```

## Behavior

`A` is the row accepted by the sink, `B` its result. Leftover values `L` are not returned. On empty input the sink decides the result. Missing cells reach the sink as they appear in the rows. A schema-aware writer can reject them.

Provide `Frame.local`, the source services and the sink’s `R2`. Both error channels survive. The Polars executor does not expose a row stream. Use native `Frame.write` there.

## TypeScript

Overload 1

```ts
<A extends object, B, L, E2, R2>(sink: Sink.Sink<B, A, L, E2, R2>): <E, R>(self: Frame<A, E, R>) => Result<B, E | E2, R | R2>
```

Overload 2

```ts
<A extends object, E, R, B, L, E2, R2>(self: Frame<A, E, R>, sink: Sink.Sink<B, A, L, E2, R2>): Result<B, E | E2, R | R2>
```

### Supporting types

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Other import paths

- `import type { run } from "@foldy/frame/adapter"` · `typeof run`

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [Send the order as CSV](/foldy/docs/examples/io/convert.md)
- [Stream a response without a file](/foldy/docs/examples/io/bytes.md)

[`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L61)
