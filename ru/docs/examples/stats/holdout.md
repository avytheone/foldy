# Проверить прогноз на следующих сменах

Обе цены прошли проверку. На двух сменах, которые не вошли в обучение, среднеквадратичная ошибка равна 0,502 экземпляра.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/stats/examples/holdout.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [sales.ts](/foldy/ru/docs/examples/stats/sales.md)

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

Отложенная выборка — примеры, которые вы приберегли для проверки. Спрячьте ответы, сделайте прогноз и сравните с фактом. Для прогноза во времени оставьте последний период. Не подбирайте по нему модель, если хотите честно проверить окончательный выбор.

[Объявите модель один раз](/foldy/ru/docs/models.md)

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/ru/docs/reference/frame/Frame.derive.md) · [`expr.sub`](/foldy/ru/docs/reference/frame/expr.sub.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`expr.mul`](/foldy/ru/docs/reference/frame/expr.mul.md) · [`expr.sqrt`](/foldy/ru/docs/reference/frame/expr.sqrt.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
