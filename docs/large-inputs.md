# Process a large input incrementally

Count the slow requests in a stream of 100,000 events without collecting the rows. The example generates a slow event every hundred requests so the expected result is known. After [setup](/foldy/docs/start.md), run `bun events.ts`.

## Keep the consumer small

```ts
import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"

const events = Stream.range(1, 100000, 256).pipe(
  Stream.map(id => ({ id, slow: id % 100 === 0 })),
)
const plan = Frame.fromStream(events).pipe(
  Frame.where($ => $.slow),
  Frame.select($ => ({ id: $.id })),
)
const count = Frame.stream(plan).pipe(
  Stream.runFold(() => 0, n => n + 1),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(count)))
```

```json
1000
```

The source emits bounded chunks. The filter and projection can process them incrementally. `Stream.runFold` keeps one number as its accumulator. Increasing the input size changes the work, while the accumulator stays the same size. This example tests a streaming consumer. In an ordinary grouped report, `Frame.countWhere` can express the calculation directly.

## Put a limit in the right place

| Goal | Change |
| --- | --- |
| Inspect the first 10 slow requests | Replace the consumer with `Frame.preview(plan, { rows: 10 })` |
| Stop after 10 matching rows | Add `Frame.limit(10)` to the plan after filtering |
| Inspect only the first 10 input events | Put `Frame.limit(10)` before filtering. The example then finds zero slow events |
| Reject a result larger than 10 | Use `Frame.collect(plan, { maxRows: 10 })` and handle `OutputLimitExceeded` |
| Send all matches to a file | Use `Frame.run` with a [CSV or JSON Lines sink](/foldy/docs/destinations.md) |

On a never-ending input, waiting for ten matches can last indefinitely. Limit the source or give the application a time or cancellation policy. With chunked reads the producer can already have supplied more rows when a consumer stops.

## Check the expensive steps

A global sort, a local window or a snapshot can hold all rows. A join indexes the right input. Grouping costs depend on the number of keys and the aggregate. Estimates such as quantiles can retain observations. Removing unused fields and filtering early helps when it preserves the question.

A limit on the final result does not bound earlier work. For a Parquet input, consider a [native projection and write](/foldy/docs/parquet.md) on Polars. For a local file stream, bound record size as well as result size. See [CSV parsing](/foldy/docs/csv.md) and [stream lifetime](/foldy/docs/streams-and-snapshots.md).

## API in this code

[`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
