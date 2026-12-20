# Forecast.HoltWinters

`@foldy/forecast` · function

Сглаживает уровень, тренд и аддитивную сезонность. Нужно хотя бы `2 * period + 1` наблюдений. Для начала проверьте, стабильна ли амплитуда колебаний в исходных единицах.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
class Demand extends Forecast.HoltWinters("app/Demand", options) {}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type HoltWintersOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { period: 2, alpha: 0.4, beta: 0.1, gamma: 0.2 } satisfies HoltWintersOptions
class Demand extends Forecast.HoltWinters("lab/Demand", {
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
[5,7]
```

## Поведение

Параметр `period` считает наблюдения в цикле независимо от единицы времени. Допустимо целое от 2 до 4 294 967 295. Для недельного цикла на дневной сетке задайте 7. Пропущенный день нарушает сетку.

Средние первых двух циклов задают начальный наклон. Параметр `gamma` обновляет сезонную компоненту при условии `alpha + gamma <= 1`.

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
<const I extends string, const V extends number, const C extends ColumnSchemas>(id: I, options: Omit<SeriesOptions<C>, "time" | "value"> & { readonly time: Measurement<C>; readonly value: Measurement<C>; } & HoltWintersOptions & { readonly version: V; }): ForecastModel<I, V, RequiredColumns<C>, "holtWinters">
```

### Типы из сигнатуры

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## См. также

- [Откуда берётся субботний пик](/foldy/ru/docs/smoothing.md)

- [Объяснить субботний пик](/foldy/ru/docs/examples/forecast/components.md)

[`HoltWintersOptions`](/foldy/ru/docs/reference/forecast/HoltWintersOptions.md) · [`Forecast.Holt`](/foldy/ru/docs/reference/forecast/Forecast.Holt.md) · [`Forecast.SeasonalNaive`](/foldy/ru/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md) · [`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`SeriesOptions`](/foldy/ru/docs/reference/forecast/SeriesOptions.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L47)
