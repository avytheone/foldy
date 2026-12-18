# Сгруппировать запросы и посчитать долю

Получим по одной строке на сервис со средним временем ответа и долей измеренных запросов дольше 100 мс. Сохраним в отчёте сервис, у которого нет ни одного измерения. После [подготовки](/foldy/ru/docs/start.md) запустите `bun latency.ts`.

## Оставьте два счётчика

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const requests = Frame.fromRows([
  { service: "api", ms: 120 },
  { service: "api", ms: null },
  { service: "api", ms: 60 },
  { service: "web", ms: null },
])
const report = requests.pipe(
  Frame.groupBy($ => ({ service: $.service })),
  Frame.summarize($ => ({
    requests: Frame.count(),
    measured: Frame.countWhere($.ms.isNotNull()),
    mean: Frame.mean($.ms),
    slow: Frame.share($.ms.gt(100)),
  })),
  Frame.orderBy($ => [$.service.asc()]),
)
const read = Frame.collect(report).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

```json
[
  {"service":"api","requests":3,"measured":2,"mean":90,"slow":0.5},
  {"service":"web","requests":1,"measured":0,"mean":null,"slow":null}
]
```

API получил три запроса и измерил два. Один из измеренных занял больше 100 мс. Вызов `Frame.share` делит единицу на два, поскольку для пропуска результат `$.ms.gt(100)` неизвестен. У веб-сервиса нет измеренных запросов. И доля, и среднее равны `null`.

## Осознанно смените знаменатель

Чтобы узнать долю заведомо медленных запросов среди **всех** запросов, замените `Frame.share($.ms.gt(100))` на `Frame.ratio(Frame.countWhere($.ms.gt(100)), Frame.count())`. Для API получится одна треть. Если среди пропущенных тоже возможны медленные запросы, это нижняя граница фактической доли.

Фильтр `Frame.requireValues("ms")` до группировки удалит веб-сервис. Если взять полный справочник сервисов и [присоединить](/foldy/ru/docs/join-tables.md) к нему результаты, можно показать и сервисы совсем без трафика.

Чтобы сохранить отдельные запросы рядом с групповой статистикой, используйте [окно](/foldy/ru/docs/query-shape.md). Квартили и разброс одного измерения доступны в [описании выборки](/foldy/ru/docs/describe-sample.md).

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Frame.groupBy`](/foldy/ru/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/ru/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/ru/docs/reference/frame/Frame.count.md) · [`Frame.countWhere`](/foldy/ru/docs/reference/frame/Frame.countWhere.md) · [`expr.isNotNull`](/foldy/ru/docs/reference/frame/expr.isNotNull.md) · [`Frame.mean`](/foldy/ru/docs/reference/frame/Frame.mean.md) · [`Frame.share`](/foldy/ru/docs/reference/frame/Frame.share.md) · [`expr.gt`](/foldy/ru/docs/reference/frame/expr.gt.md) · [`Frame.orderBy`](/foldy/ru/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/ru/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/ru/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
