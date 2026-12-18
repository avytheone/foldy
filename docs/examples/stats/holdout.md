# Check the forecast on later shifts

Both prices pass the check. On two shifts held out of training, the root mean squared error is 0.502 copies.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/holdout.ts
```

When copying this program, include these files in the same folder.

- [sales.ts](/foldy/docs/examples/stats/sales.md)

[stats/examples/holdout.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/holdout.ts)

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { Sales, sales } from "./sales.ts"

type Shift = { visitors: number; listPrice: number; discount: number; copies: number }
export const holdout = Frame.fromRows([
  { visitors: 25, listPrice: 22, discount: 2, copies: 6 },
  { visitors: 35, listPrice: 21, discount: 1, copies: 9 },
])

// Check and score the same rows. Only the error calculation uses realized sales.
export const evaluate = <E, R>(later: Frame<Shift, E, R>) => later.pipe(
  Frame.derive($ => ({ price: $.listPrice.sub($.discount) })),
  Frame.withMaterialized(batch => Effect.gen(function*() {
    const [audit] = yield* batch.pipe(
      Frame.summarize($ => ({ n: Frame.count(), valid: Frame.countWhere($.price.gt(0)) })),
      Frame.collect,
    )
    if (!audit || !audit.n || audit.valid !== audit.n) return { audit, rmse: null }
    const scored = yield* Sales.predict(batch)
    const [metric] = yield* scored.pipe(
      Frame.summarize($ => {
        const error = $.copies.sub($.expectedSales)
        return { rmse: Frame.mean(error.mul(error)).sqrt() }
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
```

A holdout is a set of examples kept out of training. Hide their answers, predict them, then compare with reality. When predicting the future, reserve a later period and keep those answers out of model selection too.

[Declare a model once](/foldy/docs/models.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.mean`](/foldy/docs/reference/frame/Frame.mean.md) · [`expr.mul`](/foldy/docs/reference/frame/expr.mul.md) · [`expr.sqrt`](/foldy/docs/reference/frame/expr.sqrt.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
