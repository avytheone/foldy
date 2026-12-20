# Frame.fromEffect

`@foldy/frame` · function

Describe a repeatable read of an array. The Effect is run each time the local executor reads this source.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fromEffect(read)
Frame.fromEffect(unknownInput, { schema: Row })
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

let reads = 0
const plan = Frame.fromEffect(Effect.sync(() => [{ n: ++reads }]))
const summarize = (snapshot: Frame.Materialized<{ n: number }>) => Effect.all([
  Frame.collect(snapshot),
  Frame.preview(snapshot, { rows: 1 }),
])
const report = Frame.withMaterialized(plan, summarize)
const rows = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify({ rows, reads }))
```

Expected output

```json
{"rows":[[{"n":1}],[{"n":1}]],"reads":1}
```

## Behavior

An Effect yielding typed objects needs no codec. For an unknown payload, pass a schema for one row. The decoder checks the whole array and determines which missing values are valid. An empty array yields zero rows.

The output keeps the read’s `E` and `R`. The schema overload adds `SchemaError` and decoder services. Running `Frame.check` does not run the read. The example uses a snapshot to share a single invocation.

## TypeScript

Overload 1

```ts
<A extends object, E, R>(read: Effect.Effect<ReadonlyArray<A>, E, R>): Frame<A, E, R>
```

Overload 2

```ts
<A extends object, E, R, SR>(read: Effect.Effect<unknown, E, R>, options: { readonly schema: Schema.ConstraintDecoder<A, SR>; }): Frame<A, E | Schema.SchemaError, R | SR>
```

### Other import paths

- `import type { fromEffect } from "@foldy/frame/adapter"` · `typeof fromEffect`

## See also

- [Validate an external batch](/foldy/docs/validate-input.md)

- [Run with a disconnected till](/foldy/docs/examples/frame/layers.md)
- [Refresh a live stock list](/foldy/docs/examples/frame/live-stock.md)
- [Get two consistent answers](/foldy/docs/examples/frame/snapshot.md)

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/source.ts#L33)
