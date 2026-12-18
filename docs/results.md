# Results and failures

Decide what the caller may see if the last row is bad. **Collecting** waits for the full array. A **stream** can deliver early rows while the rest are still arriving. A consumer that writes those rows needs a plan for a late error.

**Streams and errors**. The first two log lines parse. The third is broken. What has the consumer seen?

- Collect everything → An error. No complete array is available. Useful when the whole report must pass validation.
- Emit one by one → 2 lines, then an error. The first two lines may already have reached the consumer. Plan how to handle retries.

Two receipts look fine. The third has a question mark in the quantity field. Should the shop show the two good rows, or reject the daily report?

## Try the same stream three ways

[The example](/foldy/docs/examples/frame/stream.md) starts a fresh subscription for each run. Each receipt is decoded only when requested.

[Open the interactive example](/foldy/docs/results/#demo-results)

- `Frame.preview(feed, { rows: 2 })` finishes after two records. It makes no claim about the rest of the stream.
- `Frame.stream(feed)` emits two records and then fails with `SchemaError`. A consumer may already have acted on those records.
- `Frame.collect(feed)` fails with `SchemaError`. It returns no partial array. Side effects performed by the source itself are still possible.

A streaming filter can often stop early. Sorting, windows or summaries may need the entire input before producing even the first row. A stream represents a single execution of a query. To follow future changes, arrange a live source yourself.

## Limit input to a step or guard the output

| Call | When there are 11 matching rows |
| --- | --- |
| `plan.pipe(Frame.limit(10))` | A new frame. Later steps see ten rows. |
| `Frame.preview(plan, { rows: 10 })` | A successful result with ten rows. |
| `Frame.collect(plan, { maxRows: 10 })` | An `OutputLimitExceeded` failure. |

Use nonnegative safe integers. A preview of zero can succeed with an empty result. A collection capped at zero must fail on the first result row. Uniqueness checks for joins, diffs and pivot cells still apply.

## Recover from the failure you expect

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const sales = Frame.fromRows([{ id: 21 }, { id: 22 }])
const response = sales.pipe(
  Frame.collect({ maxRows: 1 }),
  Effect.map(rows => ({ status: "ready" as const, rows })),
  Effect.catchTag("OutputLimitExceeded", error =>
    Effect.succeed({ status: "too-large" as const, limit: error.maxRows }),
  ),
)
console.log(await Effect.runPromise(response.pipe(Effect.provide(Frame.local))))
```

An empty array is a successful query with no matches. A count of zero is a measurement. A null mean means no known observation. Preserve those distinctions when you handle an error.

| Failure | Check first |
| --- | --- |
| `SchemaError` or `RecordError` | Input shape and decoder. File errors include a [record address](/foldy/docs/io.md). |
| `InvalidPlan` | The query, its options or its column references. |
| `DataViolation` | `rule` identifies a failed assumption about the values. |
| `UnsupportedOperation` | The executor lacks `operation`. |
| `ExportDenied` | The executor refused the export. Respect its policy. |
| `ExpiredMaterialization` | The snapshot’s scope has closed. |
| `ExecutionFailed` | Inspect the underlying `cause` in a trusted log. |
| `TargetExists` | A [file destination](/foldy/docs/destinations.md) is already occupied. |

## Send rows somewhere else

Pass a sink from `effect` to `Frame.run(plan, sink)` to preserve its result, additional errors and services. For a native write such as `Frame.write(plan, Parquet.target(path))`, the executor handles the entire export. [Choose an adapter](/foldy/docs/adapters.md) based on who owns execution.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
