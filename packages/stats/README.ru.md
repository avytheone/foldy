# `@foldy/stats`

[Руководство](https://avytheone.github.io/foldy/ru/docs/stats/) · [API](https://avytheone.github.io/foldy/ru/docs/stats-api/) · [Примеры](https://avytheone.github.io/foldy/ru/docs/examples/) · [English](README.md)

Анализируйте типизированные таблицы Foldy с помощью Effect. Выбирайте столбцы привычными выражениями запроса. Подберите распределение, сравните группы или обучите регрессию и примените её к новой таблице.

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

- [Оцените спрос](https://avytheone.github.io/foldy/ru/docs/distributions/) с помощью `Distribution.poisson` или `Stats.fitDistribution`. Для квантилей, вероятностей и воспроизводимых случайных выборок исполнитель Frame не нужен.
- [Изучите связи](https://avytheone.github.io/foldy/ru/docs/correlation/) с помощью коэффициентов Пирсона, Спирмена, Кендалла и типизированных матриц.
- [Выберите способ сравнения](https://avytheone.github.io/foldy/ru/docs/groups-and-ranks/) для пар, независимых групп, частот или рангов.
- [Постройте модель и получите прогноз](https://avytheone.github.io/foldy/ru/docs/regression/) с помощью МНК, биномиальной или пуассоновской регрессии. Найдите влиятельные наблюдения и проверьте линейные ограничения.
- [Примените бутстреп к неделям и найдите главные компоненты](https://avytheone.github.io/foldy/ru/docs/resampling/).

Для оценки моделей выбранные данные собираются в памяти. Заранее отфильтруйте строки и укажите `maxRows`. Дисперсию, ковариацию и корреляцию по группам можно посчитать через `Agg` в самом запросе. На границе приложения подключите `Frame.local` или [исполнитель для Parquet](https://avytheone.github.io/foldy/ru/docs/polars/).

## Запуск из исходников

До первого релиза в npm [подготовьте проект](https://avytheone.github.io/foldy/ru/docs/start/) и выполните команду из корня репозитория.

```sh
bun packages/stats/examples/sales.ts
bun packages/stats/examples/paired-sales.ts
```

[Foldy на GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
