# `@foldy/stats`

[Руководство](https://avytheone.github.io/foldy/ru/docs/stats/) · [Модели](https://avytheone.github.io/foldy/ru/docs/models/) · [Обучение и сохранение](https://avytheone.github.io/foldy/ru/docs/fit-and-save/) · [API](https://avytheone.github.io/foldy/ru/docs/reference/#stats) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [English](README.md)

Анализируйте типизированные таблицы Foldy с помощью Effect. Выбирайте столбцы привычными выражениями запроса. Подберите распределение, сравните группы или обучите регрессию и примените её к новой таблице.

| Задача | API | Пример |
| --- | --- | --- |
| [Анализ по оптикам полей](https://avytheone.github.io/foldy/ru/docs/optics/) | [`Stats.describe(price)`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.describe) | [offer-prices.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/offer-prices/) |
| [Обучение и сохранение модели](https://avytheone.github.io/foldy/ru/docs/models/) | [`Stats.Ols`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.Ols) | [sales.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/sales/) |
| [Описание выборки](https://avytheone.github.io/foldy/ru/docs/stats/) | [`Stats.describe`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.describe) | [pilot.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/pilot/) |
| [Вероятность превышения порога](https://avytheone.github.io/foldy/ru/docs/distributions/) | [`Distribution.poisson`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Distribution.poisson) | [stock-risk.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/stock-risk/) |
| [Подбор распределения](https://avytheone.github.io/foldy/ru/docs/distributions/) | [`Stats.fitDistribution`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.fitDistribution) | [listening-time.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/listening-time/) |
| [Парные сравнения](https://avytheone.github.io/foldy/ru/docs/mean-tests/) | [`Stats.pairedTTest`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.pairedTTest) | [paired-sales.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/paired-sales/) |
| [Сравнение групп и поправки на множественность](https://avytheone.github.io/foldy/ru/docs/groups-and-ranks/) | [`Stats.anova`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.anova) | [playlists.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/playlists/) |
| [Сравнение долей](https://avytheone.github.io/foldy/ru/docs/proportions/) | [`Stats.fisherExact`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.fisherExact) | [invitations.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/invitations/) |
| [Матрицы корреляций](https://avytheone.github.io/foldy/ru/docs/correlation/) | [`Stats.correlationMatrix`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.correlationMatrix) | [audience.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/audience/) |
| [Кластерный бутстреп](https://avytheone.github.io/foldy/ru/docs/resampling/) | [`Stats.bootstrapMean`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.bootstrapMean) | [weekly-interval.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/weekly-interval/) |
| [Прогнозные интервалы](https://avytheone.github.io/foldy/ru/docs/regression/) | [`Stats.estimate`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.estimate) | [forecast.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/forecast/) |
| [Модели интенсивности событий](https://avytheone.github.io/foldy/ru/docs/generalized-models/) | [`Stats.Glm`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.Glm) | [booth-hours.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/booth-hours/) |
| [Проекция на главные компоненты](https://avytheone.github.io/foldy/ru/docs/resampling/) | [`Stats.Pca`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.Pca) | [release-profile.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/release-profile/) |
| [Проверка остатков](https://avytheone.github.io/foldy/ru/docs/diagnostics/) | [`Stats.autocorrelation`](https://avytheone.github.io/foldy/ru/docs/stats-api/#Stats.autocorrelation) | [weekly-errors.ts](https://avytheone.github.io/foldy/ru/docs/examples/stats/weekly-errors/) |

## Одна модель для приложения

Объявите модель классом, обучите её при создании слоя и получите прогноз на новых данных. У следующей смены пока нет поля `sold`.

```ts
import { Effect, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

class Sales extends Stats.Ols("example/Sales", {
  version: 1, as: "expected",
  requires: { visitors: Schema.Number },
  trainOnly: { sold: Schema.Number },
  predictors: $ => ({ traffic: $.visitors }),
  response: $ => $.sold,
}) {}

const history = Frame.fromRows([
  { visitors: 20, sold: 5 }, { visitors: 30, sold: 9 }, { visitors: 40, sold: 10 },
])
const next = Frame.fromRows([{ visitors: 30 }])

const active = Layer.effect(Sales.Current, Sales.fit(history))
const forecast = Sales.predict(next).pipe(Effect.flatMap(Frame.collect))
console.table(await Effect.runPromise(forecast.pipe(
  Effect.provide(active), Effect.provide(Frame.local),
)))
```

При 30 посетителях прогноз равен **8 продажам**. Для разового запуска достаточно `const model = yield* Sales.fit(history)` и `model.predict(next)`. [Сохраните модель через Sales.Fitted](https://avytheone.github.io/foldy/ru/docs/models/) или [свяжите прогноз с Effect Atom](https://avytheone.github.io/foldy/ru/docs/reactivity/).

## Стоит ли отдать место полки под кабину прослушивания?

Магазин сравнивает две смены каждую неделю. Кабина занимает место полки, с которой обычно продают две пластинки. На сколько больше продают в смену с кабиной?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { booth: 2, plain: 3 }, { booth: 10, plain: 7 }, { booth: 9, plain: 5 },
  { booth: 9, plain: 9 }, { booth: 6, plain: 4 }, { booth: 13, plain: 8 },
  { booth: 8, plain: 7 }, { booth: 7, plain: 6 }, { booth: 13, plain: 9 },
  { booth: 7, plain: 4 }, { booth: 8, plain: 10 }, { booth: 9, plain: 5 },
  { booth: 4, plain: null },
])
const report = shifts.pipe(Stats.pairedTTest({
  x: $ => $.booth,
  y: $ => $.plain,
  maxRows: 13,
}))
const result = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(result.n, result.dropped, result.estimate, result.confidenceInterval)
```

Для последней смены нет пары. Остальные **12 пар** дают в среднем **две дополнительные продажи** с 95%-м доверительным интервалом от **0,59 до 3,41**. [Измените порог](https://avytheone.github.io/foldy/ru/docs/mean-tests/) и посмотрите, почему роста относительно нуля ещё недостаточно для решения.

Для оценки моделей выбранные данные собираются в памяти. Заранее отфильтруйте строки и укажите `maxRows`. Дисперсию, ковариацию и корреляцию по группам можно посчитать через `Frame.variance`, `Frame.covariance` и `Frame.correlation` внутри `Frame.summarize`. На границе приложения подключите `Frame.local` или [исполнитель для Parquet](https://avytheone.github.io/foldy/ru/docs/polars/).

## Запуск из исходников

У всех библиотек Foldy общая версия. Серия `0.0.*` предназначена для локальных сборок. В npm первой выйдет версия `0.1.0`.

[Подготовьте проект](https://avytheone.github.io/foldy/ru/docs/start/) и выполните команды из корня репозитория.

```sh
bun packages/stats/examples/sales.ts
bun packages/stats/examples/paired-sales.ts
```

[Foldy на GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
