import { Effect, Layer } from "effect"
import { Agg, Columns, Frame } from "@foldy/frame"
import { Sales, sales } from "./sales.ts"

type Shift = { visitors: number; listPrice: number; discount: number; copies: number }
export const holdout = Frame.fromRows([
  { visitors: 25, listPrice: 22, discount: 2, copies: 6 },
  { visitors: 35, listPrice: 21, discount: 1, copies: 9 },
])

// Check and score the same rows. Only the error calculation uses realized sales.
export const evaluate = <E, R>(later: Frame<Shift, E, R>) => later.pipe(
  Columns.derive($ => ({ price: $.listPrice.sub($.discount) })),
  Frame.withMaterialized(batch => Effect.gen(function*() {
    const [audit] = yield* batch.pipe(
      Frame.summarize($ => ({ n: Agg.count(), valid: Agg.countWhere($.price.gt(0)) })),
      Frame.collect,
    )
    if (!audit || !audit.n || audit.valid !== audit.n) return { audit, rmse: null }
    const scored = yield* Sales.predict(batch)
    const [metric] = yield* scored.pipe(
      Frame.summarize($ => {
        const error = $.copies.sub($.expectedSales)
        return { rmse: Agg.mean(error.mul(error)).sqrt() }
      }),
      Frame.collect,
    )
    return { audit, rmse: metric!.rmse }
  })),
)

if (import.meta.main) {
  const active = Layer.effect(Sales.Current, Sales.fit(sales))
  console.log(await Effect.runPromise(evaluate(holdout).pipe(Effect.provide(active), Effect.provide(Frame.local))))
}
