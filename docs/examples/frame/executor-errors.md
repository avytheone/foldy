# Allow a statistic, deny an export

The archive reports a quantile. Preview fails with ExportDenied and snapshots with UnsupportedOperation.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/executor-errors.ts
```

[frame/examples/executor-errors.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/executor-errors.ts)

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"

// This example models an archive API that offers quantiles and rejects raw exports.
const archive = Layer.effect(Frame.Executor, Frame.Executor.useSync(base => Frame.Executor.make({
  check: base.check,
  quantile: base.quantile,
  execute: () => Effect.fail(new Frame.ExportDenied({ message: "Receipts cannot leave the archive." })),
}))).pipe(Layer.provide(Frame.local))

const receipts = Frame.fromRows([{ cents: 1200 }, { cents: 1400 }])
const report = Effect.gen(function*() {
  yield* Frame.check(receipts)
  return yield* Effect.all({
    p90: Frame.quantile(Frame.series(receipts, $ => $.cents), 0.9, { method: "nearestRank", empty: "null" }),
    preview: Frame.preview(receipts, { rows: 1 }).pipe(Effect.result),
    snapshot: Frame.materialize(receipts).pipe(Effect.asVoid, Effect.result),
  })
})

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.scoped, Effect.provide(archive))), null, 2))
```

An adapter connects an external system to Foldy. If the system can supply rows, start with a source. If it can run a query plan itself, an executor can move work closer to the data and return a smaller result.

[Writing an adapter](/foldy/docs/adapters.md)

## API in this code

[`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.Executor.make`](/foldy/docs/reference/frame/Frame.Executor.make.md) · [`Frame.ExportDenied`](/foldy/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`Frame.series`](/foldy/docs/reference/frame/Frame.series.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.materialize`](/foldy/docs/reference/frame/Frame.materialize.md)
