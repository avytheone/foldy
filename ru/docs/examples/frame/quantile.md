# Когда ждать доставку?

По ближайшему рангу 90-й процентиль равен 20 дням. Линейная интерполяция по тем же четырём наблюдениям даёт 17 дней.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/frame/examples/quantile.ts
```

[frame/examples/quantile.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/quantile.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// How many days should we allow for 90% of shipments? One arrival date is unknown.
const leadDays = Frame.fromValues([2, 4, null, 10, 20])
const estimates = Effect.all({
  observed: Frame.quantile(leadDays, 0.9, { method: "nearestRank", empty: "null" }),
  interpolated: Frame.quantile(leadDays, 0.9, { method: "linear", empty: "null" }),
})

console.log(JSON.stringify(await Effect.runPromise(estimates.pipe(Effect.provide(Frame.local))), null, 2))
```

Квантиль отвечает на вопрос «во сколько времени укладывается заданная доля запросов?». Для этого нужны длительности отдельных запросов. Медиана отмечает середину отсортированного списка, а 95-й процентиль, или p95, помогает оценить долгие ожидания. Некоторые запросы идут ещё дольше.

[Группы и квантили](/foldy/ru/docs/aggregation.md)

## API в коде

[`Frame.fromValues`](/foldy/ru/docs/reference/frame/Frame.fromValues.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
