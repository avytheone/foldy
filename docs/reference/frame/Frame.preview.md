# Frame.preview

`@foldy/frame` · function

Read up to the requested number of rows into a readonly array. Longer results are truncated without an overflow error.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.preview(plan, { rows: 5 })
plan.pipe(Frame.preview({ rows: 5 }))
```

Result `Effect.Effect<ReadonlyArray<A>, E | Frame.Failure, R | Frame.Executor>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const options: Frame.PreviewOptions = { rows: 1 }
const read = data.pipe(Frame.preview(options), Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ n: 1 }, { n: 2 }])
const options: Frame.PreviewOptions = { rows: 1 }
const read = Frame.preview(data, options).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"n":1}]
```

## Behavior

`rows` is a required nonnegative safe integer. Invalid bounds give `Frame.InvalidPlan`. Zero or an empty result gives an empty array. A shorter result is returned as is, including missing cells.

Execution can stop before the end of a stream, leaving later data unchecked. A sort or join may still require a full read, even at zero. Local and Polars executors support previews. Specify `Frame.limit` if later operations should see the truncated input.

## TypeScript

Overload 1

```ts
(options: PreviewOptions): <A extends object, E, R>(self: Frame<A, E, R>) => Rows<A, E, R>
```

Overload 2

```ts
<A extends object, E, R>(self: Frame<A, E, R>, options: PreviewOptions): Rows<A, E, R>
```

### Supporting types

```ts
type Rows<A, E, R> = Result<ReadonlyArray<A>, E, R>;
```

```ts
type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>;
```

### Other import paths

- `import type { preview } from "@foldy/frame/adapter"` · `typeof preview`

## See also

- [Streams and snapshots](/foldy/docs/streams-and-snapshots.md)

- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [A bad receipt after two good ones](/foldy/docs/examples/frame/stream.md)
- [Plan a Parquet report](/foldy/docs/examples/io/parquet.md)

[`Frame.PreviewOptions`](/foldy/docs/reference/frame/Frame.PreviewOptions.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.limit`](/foldy/docs/reference/frame/Frame.limit.md) · [`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/execution.ts#L47)
