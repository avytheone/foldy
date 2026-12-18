# Services and layers

A **service** describes what your program needs, such as a way to read tickets. A **layer** supplies an implementation and can manage its lifetime. Choose the real client or a local test double when you run the program.

**Services and layers**. The same job counts open tickets in production and in a test. Who supplies the tickets?

- Production → API client. A layer provides a client with access to the live tracker. The count can change at each run.
- Test → 2 fixed tickets. Supply a local service with two tickets. Run the same logic without a network connection.

The till is offline. Can we still build a report, validate the query and test it against yesterday’s receipts? Yes, if the program asks for the till only when it reads.

## Start with the service you need

This small till returns raw data. The row schema turns the string `"2"` into a number. The report only knows the row it receives.

After [setup](/foldy/docs/start.md), save the program in the workspace root and run `bun till.ts`.

```ts
import { Context, Effect, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Till extends Context.Service<Till, {
  readonly read: Effect.Effect<unknown>
}>()("side-b/Till") {}

const Sale = Schema.Struct({ title: Schema.String, units: Schema.fromJsonString(Schema.Finite) })
const sales = Frame.fromEffect(Till.use(till => till.read), { schema: Sale })

const paid = <E, R>(input: Frame<typeof Sale.Type, E, R>) =>
  input.pipe(Frame.where($ => $.units.gt(0)))

const fixtures = Layer.succeed(Till, {
  read: Effect.succeed([{ title: "Orbit", units: "2" }]),
})

const program = Frame.collect(paid(sales))
const services = Layer.merge(Frame.local, fixtures)
console.log(await Effect.runPromise(program.pipe(Effect.provide(services))))
```

`Till` is a key and a contract. `fixtures` is a layer that supplies an implementation. `Frame.local` supplies a different service, `Frame.Executor`. Changing either implementation leaves `paid` alone. [Run both a working and a disconnected till](/foldy/docs/examples/frame/layers.md) to see a typed `TillOffline` failure handled with `Effect.catchTag`.

## Switch the till off

Select `check` or `collect`, then disconnect the till. The query stays the same. Watch which services the operation uses and what comes back.

[Open the interactive example](/foldy/docs/layers/#demo-layers)

Checking needs only `Frame.local`. Collecting needs a `Till` implementation as well. In the example, both the working and offline layers provide that service. The offline implementation fails when the program tries to read. Omitting the layer entirely would leave an unsatisfied TypeScript requirement.

## Read the types

In `Frame<Row, E, R>`, `Row` describes a decoded output record, `E` contains possible source and decoder failures, and `R` lists their service requirements. The generic parameters in `paid` preserve both channels. A join carries the union from both sides.

Inspect a plan with `Frame.Row<typeof sales>`, `Frame.Error<typeof sales>` and `Frame.Services<typeof sales>`. Use `Frame.Transform<A, B>` for a reusable transformation from row A to row B.

| Operation | Services at run time |
| --- | --- |
| `Frame.explain` | None. The result is a plain value. |
| `Frame.check` | `Frame.Executor` alone. |
| `collect`, `preview`, `stream`, `write` | `Frame.Executor` and the plan’s `R`. The error channel includes `Frame.Failure`. |
| `Frame.run` | Also the sink’s services. Its return type and errors are preserved. |
| `Frame.materialize` | Also `Scope`. `withMaterialized` opens its own scope. |

## Wire the layers once

- `Layer.succeed` provides a ready value. `Layer.effect` builds one with access to dependencies. For a long-lived client, pair acquisition with release using `Effect.acquireRelease` inside the layer.
- `Layer.merge` combines independent services. `Layer.provide` feeds a dependency into a layer. `Layer.provideMerge` also keeps that dependency available to the caller.
- Two executors share the same service key. Supply a separate `Effect.provide` to each branch when [comparing them](/foldy/docs/examples/frame/executors.md). Keep `Effect.runPromise` at the application boundary.

## Choose a file layer

For local queries, merge `Frame.local` with the appropriate service from `@foldy/io/node`. Keep the file handle scoped to each subscription.

| Operation | Layer to add |
| --- | --- |
| `Source.csv(path, …)` or `Source.jsonl(path, …)` | `NodeFiles.layerFileSystem` |
| `Destination.csv(path, …)` or `Destination.jsonl(path, …)` | `NodeFiles.layerWriter` |
| Read and write paths | `NodeFiles.layer` |
| App-owned byte streams and sinks | Only the services of the stream, sink and schema |

[Effect’s guide to layers](https://effect.website/docs/v4/requirements-management/layers) covers composition. [Layer memoization](https://effect.website/docs/v4/requirements-management/layer-memoization) explains why two consumers can share one client. Use a [snapshot](/foldy/docs/streams-and-snapshots.md) when they also need the same data.

In [reactive queries](/foldy/docs/reactivity.md), reuse an executor layer and a fitted model across parameter changes.

[Follow the error and service types](/foldy/docs/effect-and-errors.md) · [Build a reactive report](/foldy/docs/reactivity.md)

## API in this code

[`Frame.fromEffect`](/foldy/docs/reference/frame/Frame.fromEffect.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
