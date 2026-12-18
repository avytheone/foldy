# Errors and requirements in Effect

A transport feed can be offline, send a broken record or answer with no arrivals. Those outcomes deserve different responses. If you represent all three with an empty array, the report can say “no delays” during an outage.

## Follow one read through three environments

The `Feed` service describes the read. A layer supplies an implementation. The query stays fixed while three small implementations exercise success, transport failure and invalid data.

```ts
import { Context, Data, Effect, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Offline extends Data.TaggedError("Offline")<{}> {}
class Feed extends Context.Service<Feed, {
  read: Effect.Effect<unknown, Offline>
}>()("transport/Feed") {}

const source = Frame.fromEffect(Feed.use(s => s.read), {
  schema: Schema.Struct({ delay: Schema.Number }),
})
const read = Frame.collect(source).pipe(
  Effect.catchTag("Offline", () => Effect.succeed("retry later" as const)),
  Effect.catchTag("SchemaError", () => Effect.succeed("reject batch" as const)),
)
const run = (service: Feed["Service"]) =>
  read.pipe(Effect.provide(Layer.merge(Frame.local, Layer.succeed(Feed, service))))

const program = Effect.all([
  run({ read: Effect.succeed([{ delay: 7 }]) }),
  run({ read: Effect.fail(new Offline()) }),
  run({ read: Effect.succeed([{ delay: "?" }]) }),
])
console.log(JSON.stringify(await Effect.runPromise(program)))
```

```json
[[{"delay":7}],"retry later","reject batch"]
```

The two strings make the branches visible here. A real application could return a tagged result or retry only the transport failure. A schema failure calls for inspecting the producer. Retrying the same bytes will reproduce the same error.

## Read the two channels from the outside in

For `Effect.Effect<Success, Error, Requirements>`, success is what `yield*` returns. The error type lists expected failures for a caller to handle. Requirements list missing services. An Effect is ready to run with `Effect.runPromise` once its requirements have narrowed to `never`. Unhandled failures still reject the promise.

| Stage | Expected failures | Services still required |
| --- | --- | --- |
| `source`, as a frame | `Offline`, `Schema.SchemaError` | `Feed` |
| `Frame.check(source)` | `Frame.Failure` | `Frame.Executor` |
| `Frame.collect(source)` | Source failures and `Frame.Failure` | `Feed` and `Frame.Executor` |
| `read` after both handlers | `Frame.Failure` | Same two |
| `run(service)` | `Frame.Failure` | None |

A transformation keeps source errors in its type even when a particular input will never trigger them. The type describes possible programs. A provably empty plan can sometimes skip a read, while checks such as join uniqueness can still run. Do not rely on a filter to protect an invalid source.

## Decide where to handle a failure

Catch tags where you have a recovery policy. An ingest service knows whether to quarantine a record. A UI knows whether to keep displaying the last successful report. Library code often does best by retaining the original failure.

`Effect.catchTag` cannot intercept a synchronous exception thrown before an Effect exists. Builders run during plan construction. For model declarations an invalid identity can throw immediately. During execution, preserve structured fields such as `Frame.DataViolation.rule` and `StatsError.reason`. Use the [error guide](/foldy/docs/troubleshooting.md) to decide what to inspect.

For a concrete service boundary, [provide a layer](/foldy/docs/layers.md). Next, decide [when to share rows](/foldy/docs/streams-and-snapshots.md).

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
