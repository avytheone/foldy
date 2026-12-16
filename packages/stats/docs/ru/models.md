# Объявите модель один раз

До завтрашней смены известны цена и ожидаемая посещаемость. Число проданных экземпляров станет известно только после закрытия. Опишем это различие в типах модели.

## Обучите на истории и примените к расписанию

Объявите класс через `Stats.Ols` и дайте ему постоянный идентификатор. Вызывайте статические методы прямо у класса, без `new`. В первом расчёте используем результат `Sales.fit` напрямую. Во втором загружаем ту же модель из JSON и подключаем через слой Effect.

```ts
import { Frame } from "@foldy/frame"
import { Effect, Layer, Schema } from "effect"
import { Stats } from "@foldy/stats"

const sales = Frame.fromRows([
  { visitors: 20, price: 18, copies: 6 }, { visitors: 20, price: 22, copies: 4 },
  { visitors: 30, price: 18, copies: 9 }, { visitors: 30, price: 22, copies: 5 },
  { visitors: 40, price: 18, copies: 11 }, { visitors: 40, price: 22, copies: 8 },
])
const upcoming = Frame.fromRows([
  { slot: "early", visitors: 25, price: 20 },
  { slot: "late", visitors: 35, price: 20 },
])

class Sales extends Stats.Ols("side-b/Sales", {
  version: 1,
  as: "expectedSales",
  requires: { visitors: Schema.Number, price: Schema.Number },
  trainOnly: { copies: Schema.Number },
  response: $ => $.copies,
  predictors: $ => ({ traffic: $.visitors, price: $.price }),
  covariance: "HC3",
}) {}

const report = Effect.gen(function*() {
  const model = yield* Sales.fit(sales)
  const direct = model.predict(upcoming)

  const Json = Schema.fromJsonString(Sales.Fitted)
  const text = yield* Schema.encodeEffect(Json)(model)
  const active = Layer.effect(Sales.Current, Schema.decodeUnknownEffect(Json)(text))
  const restored = yield* Sales.predict(upcoming).pipe(Effect.provide(active))

  return { direct: yield* Frame.collect(direct), restored: yield* Frame.collect(restored) }
})
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

Оба варианта сохраняют название смены, посещаемость и цену. К ним добавляется один столбец.

| slot | visitors | price | expectedSales |
| --- | ---: | ---: | ---: |
| early | 25 | 20 | 6,0417 |
| late | 35 | 20 | 8,2917 |

В [sales.ts](../../examples/sales.ts) обучение и применение модели разделены на две программы. В [holdout.ts](../../examples/holdout.ts) уже известны продажи за эти смены — 6 и 9 экземпляров. Проверим обе цены и измерим ошибку на том же снимке. Среднеквадратичная ошибка (RMSE) составит **0,502 экземпляра**. Двух строк хватает для демонстрации расчёта. Чтобы судить о качестве прогноза, понадобится независимая выборка побольше.

## Разделите входные данные

- В `requires` перечислите декодированные поля, известные на момент прогноза. Селектор `predictors` видит только их. Ключи результата задают имена коэффициентов, здесь это `traffic` и `price`.
- `trainOnly` добавляет поля, которые доступны только в `response`. Откликом может быть выражение. Для смены без `copies` можно получить прогноз, а для обучения такой строки недостаточно. Разделите ключи между двумя наборами и декодируйте данные в [источнике](../../../frame/docs/ru/results.md).
- `as` по умолчанию равен `prediction`. Выберите свободное имя. TypeScript сохранит дополнительные столбцы, ошибки и зависимости нового источника.
- Используйте чистые селекторы. Foldy один раз строит выражения для объявления. Проверьте, когда на самом деле становится известно каждое значение. В столбец подходящего типа всё ещё может попасть информация из будущего.

Обучение собирает выбранные строки в памяти. Заранее отфильтруйте данные и задайте `maxRows`. Лимит действует до удаления пропусков. Если пропуски в регрессии недопустимы, укажите `missing: "fail"`. Для PCA всегда нужны полные данные.

## Выберите версию явно или через слой

| Выражение | Результат |
| --- | --- |
| `yield* Sales.fit(sales)` | Независимая обученная модель. Равнозначные варианты — `yield* sales.pipe(Sales.fit)`, `yield* Stats.fit(sales, Sales)` и `yield* sales.pipe(Stats.fit(Sales))`. |
| `model.predict(upcoming)` | Ленивый фрейм. Можно написать `upcoming.pipe(model.predict)`. |
| `yield* Sales.Current` | Модель, которую предоставило приложение. Её тип в TypeScript — `typeof Sales.Fitted.Type`. |
| `yield* Sales.predict(upcoming)` | Такой же ленивый план с моделью из окружения. |
| `Sales.Fitted` | Кодек Effect Schema для сохранения модели и её восстановления с этим объявлением. |
| `yield* Frame.collect(plan)` | Выполнение с новым источником и его исполнителем. Сервисы обучения больше не нужны. |

Обучение не заменяет активную версию. Для обучения при запуске используйте `Layer.effect(Sales.Current, Sales.fit(sales))`. Для теста подойдёт `Layer.succeed(Sales.Current, model)`. Сохраните слой между пересчётами [реактивного прогноза](../../../frame/docs/ru/reactivity.md).

Чтобы сравнить две модели, добавьте в один запрос `Stats.predict(baseline, { as: "baseline" })` и `Stats.predict(candidate, { as: "candidate" })`. Если имена входных полей изменились, передайте `predictors`. Для разового анализа подойдут функции `Stats.ols`, `Stats.glm` и `Stats.pca`. Они выводят поля прямо из фрейма. Повторное применение исходных выражений у них требует совместимости со всей обучающей строкой.

## Сохраните модель и оставьте объявление в коде

Используйте кодек Effect Schema `Sales.Fitted`. Обычный вызов `JSON.stringify(model)` теряет внутренние параметры. Кодек сохраняет нормированные параметры и статистики обучения. При загрузке он восстанавливает таблицу коэффициентов и привязывает локальные выражения. Исходные строки, функции и сервисы в JSON не попадают. В принимающей программе нужно то же объявление модели.

У каждой модели должен быть свой идентификатор и целая положительная `version`. Меняйте версию при смене единиц, входных данных или смысла модели. Для разных запусков обучения в пределах версии можно завести отдельные ключи хранения. У форматов `foldy/ols/1`, `foldy/glm/1` и `foldy/pca/1` своя нумерация. При загрузке проверяются идентификатор, версия, отпечаток выражений, порядок признаков, размерности и числовые ограничения. Несовместимый снимок даёт `SchemaError`. Проверки не подтверждают происхождение чисел и не обнаружат смену единиц в источнике.

## Выберите семейство моделей

- Для [линейной регрессии](regression.md) используйте `Stats.Ols`. Интервалы рассчитывает `Stats.estimate`, ограничения на коэффициенты проверяют `Stats.contrast` и `Stats.wald`.
- Для [счётных данных и вероятностей](generalized-models.md) используйте `Stats.Glm`. В пуассоновской модели укажите поле экспозиции в `requires`, чтобы при прогнозе можно было подставить новую длительность.
- Для [главных компонент](resampling.md) используйте `Stats.Pca`. Ключ сортировки укажите в `trainOnly`. Координаты по заданным осям добавят `model.project(frame)` и `yield* Profile.project(frame)`.
