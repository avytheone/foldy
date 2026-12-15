import { Effect, Ref } from "effect"
import { Agg, Frame } from "@foldy/frame"

// A new receipt arrives between reads. Which total belongs with the receipt list?
export function day(shared: boolean) {
  return Effect.gen(function*() {
    const reads = yield* Ref.make(0)
    const till = Frame.fromEffect(Ref.updateAndGet(reads, n => n + 1).pipe(
      Effect.map(n => Array.from({ length: n }, (_, index) => ({ id: index + 1, units: 2 }))),
    ))
    const report = (sales: typeof till) => Effect.all({
      receipts: Frame.collect(sales),
      totals: sales.pipe(Frame.summarize($ => ({ units: Agg.sum($.units) })), Frame.collect),
    })
    const result = yield* (shared ? Frame.withMaterialized(till, report) : report(till))
    return { ...result, reads: yield* Ref.get(reads) }
  })
}

if (import.meta.main) {
  const demo = Effect.all({ independent: day(false), shared: day(true) })
  console.log(JSON.stringify(await Effect.runPromise(demo.pipe(Effect.provide(Frame.local))), null, 2))
}
