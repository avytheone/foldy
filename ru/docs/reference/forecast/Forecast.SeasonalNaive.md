# Forecast.SeasonalNaive

`@foldy/forecast` · function

Повторяет последний полный цикл. Для первой будущей точки используется наблюдение на цикл раньше. Нужны хотя бы `period` наблюдений.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
class Demand extends Forecast.SeasonalNaive("app/Demand", options) {}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type SeasonalOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { period: 2 } satisfies SeasonalOptions
class Demand extends Forecast.SeasonalNaive("lab/Demand", {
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
[4,6]
```

## Поведение

Параметр `period` считает наблюдения в цикле независимо от единицы времени. Допустимо целое от 2 до 4 294 967 295. Для недельного цикла на дневной сетке задайте 7. Пропущенный день нарушает сетку.

Масштаб ошибок считается по разностям через период. Одного полного цикла хватает для точек, но не для интервала. Несколько циклов позволяют заметить изменение сезонности.

## Обучение и ошибки

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

При обучении исполнитель фрейма читает проекцию, выбранная история хранится в памяти. Без `maxRows` верхней границы нет, превышение лимита даёт `Frame.OutputLimitExceeded`. Пустая или короткая история даёт `InsufficientData`. Ошибки и требования источника сохраняются.

Задайте непустой идентификатор и положительное безопасное целое `version`. При неверной идентичности `StatsError` выбрасывается при объявлении. Ошибка настроек может проявиться как исключение при первом чтении `Fitted` или как ошибка Effect при `fit` и `backtest`.

## Как получить прогноз

Выполните `yield* model.predict({ horizon })` для локального фрейма, затем прочитайте его через `Frame.collect` и `Frame.local`. Вызов `yield* model.total({ horizon })` даёт сумму с собственным интервалом. Статическим методам класса также нужен сервис `Current` этого класса.

Для интервалов предполагаются независимые нормальные инновации с постоянной дисперсией. Если масштаб ошибок оценить нельзя, `stdError`, `lower` и `upper` равны `null`. При нулевом масштабе границы совпадают. Прогнозы не округляются и не обрезаются.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas>(id: I, options: Omit<SeriesOptions<C>, "time" | "value"> & { readonly time: Measurement<C>; readonly value: Measurement<C>; } & SeasonalOptions & { readonly version: V; }): ForecastModel<I, V, RequiredColumns<C>, "seasonalNaive">
```

### Типы из сигнатуры

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

- [Повторить прошлую неделю](/foldy/ru/docs/examples/forecast/relay.md)
- [Ограничить историю 70-м днём](/foldy/ru/docs/examples/forecast/week-11.md)

[`SeasonalOptions`](/foldy/ru/docs/reference/forecast/SeasonalOptions.md) · [`Forecast.Naive`](/foldy/ru/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.HoltWinters`](/foldy/ru/docs/reference/forecast/Forecast.HoltWinters.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md) · [`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`SeriesOptions`](/foldy/ru/docs/reference/forecast/SeriesOptions.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L41)
