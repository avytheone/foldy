# Сгруппировать запросы и посчитать долю

Получим по одной строке на сервис со средним временем ответа и долей измеренных запросов дольше 100 мс. Сохраним в отчёте сервис, у которого нет ни одного измерения. После [подготовки](start.md) запустите `bun latency.ts`.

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

Фильтр `Frame.requireValues("ms")` до группировки удалит веб-сервис. Если взять полный справочник сервисов и [присоединить](join-tables.md) к нему результаты, можно показать и сервисы совсем без трафика.

Чтобы сохранить отдельные запросы рядом с групповой статистикой, используйте [окно](query-shape.md). Квартили и разброс одного измерения доступны в [описании выборки](../../../stats/docs/ru/describe-sample.md).
