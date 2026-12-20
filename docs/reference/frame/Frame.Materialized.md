# Frame.Materialized

`@foldy/frame` · type

A frame backed by a scoped snapshot. Use `Frame.Materialized<A>` for the snapshot itself or `Frame<A>` to accept it as input to a query. Reading it requires an executor. The original source errors and services were handled at creation.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Materialized`

## TypeScript

```ts
type Materialized<A extends object> = Snapshot<A>;
```

### Other import paths

- `import type { Materialized } from "@foldy/frame/adapter"` · `Materialized`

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

Its type does not prevent returning it from a scope. Finish every dependent read before the scope closes. The local executor reports `Frame.ExpiredMaterialization` on a later read.

## See also

- [Streams and snapshots](/foldy/docs/streams-and-snapshots.md)

[`Frame.materialize`](/foldy/docs/reference/frame/Frame.materialize.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L17)
