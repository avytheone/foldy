# Forecast.Holt

`@foldy/forecast` · function

Сглаживает уровень и меняющийся наклон. Начинает со второго значения и первой разности. Для оценки ошибки нужно третье наблюдение.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
class Demand extends Forecast.Holt("app/Demand", options) {}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type HoltOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { alpha: 0.5, beta: 0.5 } satisfies HoltOptions
class Demand extends Forecast.Holt("lab/Demand", {
  ...daily, version: 1, ...tuning,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Demand.fit(data)
  const future = yield* model.predict({ horizon: 2 })
  const rows = yield* Frame.collect(future)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
[6.37,6.91]
```

## Поведение

Параметр `alpha` обновляет уровень, `beta` — наклон. Коэффициент затухания `damping` по умолчанию равен 1 и лежит в (0, 1]. Задайте число меньше 1 для ослабления вклада тренда на дальних горизонтах.

Веса лежат в [0, 1]. Пропущенные веса подбирает детерминированный локальный поиск, минимизируя квадраты одношаговых ошибок после инициализации. При расчёте интервалов параметры считаются фиксированными. Оцените выбор на более поздних наблюдениях.

## Обучение и ошибки

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

При обучении исполнитель фрейма читает проекцию, выбранная история хранится в памяти. Без `maxRows` верхней границы нет, превышение лимита даёт `Frame.OutputLimitExceeded`. Пустая или короткая история даёт `InsufficientData`. Ошибки и требования источника сохраняются.

Задайте непустой идентификатор и положительное безопасное целое `version`. При неверной идентичности `StatsError` выбрасывается при объявлении. Ошибка настроек может проявиться как исключение при первом чтении `Fitted` или как ошибка Effect при `fit` и `backtest`.

## Как получить прогноз

Выполните `yield* model.predict({ horizon })` для локального фрейма, затем прочитайте его через `Frame.collect` и `Frame.local`. Вызов `yield* model.total({ horizon })` даёт сумму с собственным интервалом. Статическим методам класса также нужен сервис `Current` этого класса.

Для интервалов предполагаются независимые нормальные инновации с постоянной дисперсией. Если масштаб ошибок оценить нельзя, `stdError`, `lower` и `upper` равны `null`. При нулевом масштабе границы совпадают. Прогнозы не округляются и не обрезаются.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas>(id: I, options: Omit<SeriesOptions<C>, "time" | "value"> & { readonly time: Measurement<C>; readonly value: Measurement<C>; } & HoltOptions & { readonly version: V; }): ForecastModel<I, V, RequiredColumns<C>, "holt">
```

### Типы из сигнатуры

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## См. также

- [Откуда берётся субботний пик](/foldy/ru/docs/smoothing.md)

- [Повторить семь воскресных заказов](/foldy/ru/docs/examples/forecast/backtest.md)

[`HoltOptions`](/foldy/ru/docs/reference/forecast/HoltOptions.md) · [`Forecast.Ses`](/foldy/ru/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.HoltWinters`](/foldy/ru/docs/reference/forecast/Forecast.HoltWinters.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md) · [`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`SeriesOptions`](/foldy/ru/docs/reference/forecast/SeriesOptions.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L45)
