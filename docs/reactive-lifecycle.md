# When does a report refresh?

An arrivals screen shows a delay of three minutes. The dispatcher updates it to eight. What tells the screen to read again? A frame describes a read. The application decides which changes should trigger that read and how long to keep listening.

## Updating the source and notifying readers

```ts
import { Effect, Queue, Ref } from "effect"
import { Reactivity } from "effect/reactivity"
import { Frame } from "@foldy/frame"

const app = Effect.gen(function* () {
  const delay = yield* Ref.make(3)
  let reads = 0
  const source = Frame.fromEffect(Ref.get(delay).pipe(
    Effect.map(minutes => [{ minutes, read: ++reads }]),
  ))
  const updates = yield* Reactivity.query(Frame.collect(source), ["arrivals"])
  const first = yield* Queue.take(updates)
  yield* Ref.set(delay, 8)
  const afterEdit = reads
  yield* Reactivity.invalidate(["arrivals"])
  const next = yield* Queue.take(updates)
  return { first, afterEdit, next }
})
const program = app.pipe(
  Effect.scoped,
  Effect.provide(Reactivity.layer),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(program)))
```

```json
{"first":[{"minutes":3,"read":1}],"afterEdit":1,"next":[{"minutes":8,"read":2}]}
```

Immediately after the edit the read count is still one. The write changed the `Ref`, but the query has no subscription to that variable. Invalidating the key triggers the second read. Both steps use the same `Reactivity` service. Closing the scope releases the subscription.

A key names a dependency you have chosen. A report that reads a timetable and live delays needs a refresh when either changes. Use separate keys to avoid rerunning unrelated reports. For writes inside your application, `Reactivity.mutation` ties invalidation to success. For an external feed, invalidate after the new version is visible to the reader.

## Three different lifetimes

| Value | Typical lifetime | What invalidates it? |
| --- | --- | --- |
| The query plan | An input selection | A different route or filter produces a new plan |
| The result of a read | One refresh | A parameter change or a notification from the source |
| A fitted model provided through `Current` | The model service | A deployment or an explicit change of model version |

For an interactive threshold, read the control inside an atom with [`get(below)`](/foldy/docs/reactivity/#turn-a-parameter-into-a-dependency). The next selection can interrupt an earlier request. A view can keep displaying a previous result while it waits. Label that result with the selection that produced it.

## Consistency within one refresh

Read detail and totals from [one snapshot](/foldy/docs/streams-and-snapshots.md) within each refresh. Holding that snapshot across refreshes freezes the old data. A snapshot of one source also gives no transaction across two independent services. Carry a revision or open a transaction in the application if both must agree.

[Build a reactive report](/foldy/docs/reactivity.md) shows a parameter, a successful write and a fixed [model](/foldy/docs/statistical-models.md) whose inputs can change without another fit.

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
