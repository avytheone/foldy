# Streams and snapshots

A stream lets you start working before all the rows arrive. A snapshot makes several calculations agree on which rows arrived. A report that shows a sample above a total often needs the second property.

## Compare two subscriptions and two uses

The source increments `revision` every time a subscription starts. Ask once for the first row. Then build a new report whose detail and summary must refer to the same batch.

```ts
import { Effect, Stream } from "effect"
import { Frame } from "@foldy/frame"

let revision = 0
const calls = Frame.fromStream(Stream.suspend(() => {
  const batch = ++revision
  return Stream.make({ batch, delay: 7 }, { batch, delay: 2 })
}))

const run = Effect.gen(function* () {
  const first = yield* Frame.stream(calls).pipe(Stream.take(1), Stream.runCollect)
  const shared = yield* Frame.withMaterialized(calls, snapshot =>
    Effect.all({
      detail: Frame.preview(snapshot, { rows: 1 }),
      summary: snapshot.pipe(
        Frame.summarize($ => ({ count: Frame.count(), batch: Frame.max($.batch) })),
        Frame.collect,
      ),
    }))
  return { first, shared, revision }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "first":[{"batch":1,"delay":7}],
  "shared":{"detail":[{"batch":2,"delay":7}],"summary":[{"count":2,"batch":2}]},
  "revision":2
}
```

The first subscription saw batch 1. Materializing started the second subscription and retained batch 2. Both calculations inside the callback saw batch 2. Passing the source itself to both branches could start two independent subscriptions.

## Draw the memory boundary

`Frame.stream` returns a Stream with the source’s errors and services plus the executor and execution errors. A local filter can work on each arriving record. Downstream `Stream.take` can end the subscription early. A sort can require every input row before the first output. A join may need an index of the entire other side. Streaming the result alone gives no fixed memory bound.

`Frame.withMaterialized` reads the local result in full. Place filters and projections **before** the snapshot to reduce what it holds. An unbounded input needs a stopping rule. Keep the work that consumes the snapshot inside the callback. Returning a plan that depends on the snapshot and reading it afterwards can fail with `Frame.ExpiredMaterialization`.

## Choose a lifetime

| Need | Use | Who releases the data? |
| --- | --- | --- |
| First few rows | `Frame.preview` | Caller owns the returned array |
| Process each result once | `Frame.stream` or `Frame.run` | Stream subscription closes on exit |
| Several local results on one input | `Frame.withMaterialized` | Callback scope |
| A snapshot shared by several scoped operations | `Frame.materialize` | Enclosing Effect scope |
| Read again in another process | A [file destination](/foldy/docs/destinations.md) | The application owns the file and its version |

The Polars executor does not expose a Foldy row stream or these local snapshots. For a large native result prefer a [Parquet target](/foldy/docs/parquet.md). To consume an incremental source locally, [bound a stream and its output](/foldy/docs/large-inputs.md).

## API in this code

[`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.max`](/foldy/docs/reference/frame/Frame.max.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
