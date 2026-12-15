import { Effect, Layer } from "effect"
import { Executor, ExportDenied, Frame, Series } from "@foldy/frame"

// This example models an archive API that offers quantiles and rejects raw exports.
const archive = Layer.effect(Executor, Executor.useSync(base => Executor.make({
  check: base.check,
  quantile: base.quantile,
  execute: () => Effect.fail(new ExportDenied({ message: "Receipts cannot leave the archive." })),
}))).pipe(Layer.provide(Frame.local))

const receipts = Frame.fromRows([{ cents: 1200 }, { cents: 1400 }])
const report = Effect.gen(function*() {
  yield* Frame.check(receipts)
  return yield* Effect.all({
    p90: Series.quantile(Frame.series(receipts, $ => $.cents), 0.9, { method: "nearestRank", empty: "null" }),
    preview: Frame.preview(receipts, { rows: 1 }).pipe(Effect.result),
    snapshot: Frame.materialize(receipts).pipe(Effect.asVoid, Effect.result),
  })
})

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.scoped, Effect.provide(archive))), null, 2))
