# Forecast.Arima

`@foldy/forecast` · function

Подбирает несезонную модель авторегрессии и интегрированного скользящего среднего. После d разностей использует p прошлых наблюдений и q прошлых инноваций. В примере моделируется изменение с константой.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
class Demand extends Forecast.Arima("app/Demand", options) {}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type ArimaOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { order: [0, 1, 0], constant: true } satisfies ArimaOptions
class Demand extends Forecast.Arima("lab/Demand", {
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
[6.8,7.6]
```

## Поведение

В `order: [p, d, q]` нужны неотрицательные целые с `p + q <= 12` и `d` из {0, 1, 2}. Свободный член в шкале разностей по умолчанию включён при d = 0 и выключен в остальных случаях. При d = 2 включать его нельзя.

Для обучения нужно минимум `d + 2*p + q + Number(constant) + 1` строк. Модель фиксирует начальные наблюдения и применяет условный метод наименьших квадратов. Члены MA входят со знаком плюс. Порядок выбирается вручную, поиск может прийти к локальному оптимуму.

Интервалы прогноза учитывают распространение инноваций по рекурсии при фиксированных оценках параметров. Сравнивайте порядки на более поздних наблюдениях. При проблемах сходимости или вычислений возможна `StatsError`.

## Обучение и ошибки

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

При обучении исполнитель фрейма читает проекцию, выбранная история хранится в памяти. Без `maxRows` верхней границы нет, превышение лимита даёт `Frame.OutputLimitExceeded`. Пустая или короткая история даёт `InsufficientData`. Ошибки и требования источника сохраняются.

Задайте непустой идентификатор и положительное безопасное целое `version`. При неверной идентичности `StatsError` выбрасывается при объявлении. Ошибка настроек может проявиться как исключение при первом чтении `Fitted` или как ошибка Effect при `fit` и `backtest`.

## Как получить прогноз

Выполните `yield* model.predict({ horizon })` для локального фрейма, затем прочитайте его через `Frame.collect` и `Frame.local`. Вызов `yield* model.total({ horizon })` даёт сумму с собственным интервалом. Статическим методам класса также нужен сервис `Current` этого класса.

Для интервалов предполагаются независимые нормальные инновации с постоянной дисперсией. Если масштаб ошибок оценить нельзя, `stdError`, `lower` и `upper` равны `null`. При нулевом масштабе границы совпадают. Прогнозы не округляются и не обрезаются.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas>(id: I, options: Omit<SeriesOptions<C>, "time" | "value"> & { readonly time: Measurement<C>; readonly value: Measurement<C>; } & ArimaOptions & { readonly version: V; }): ForecastModel<I, V, RequiredColumns<C>, "arima">
```

### Типы из сигнатуры

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## См. также

- [Как авторегрессия использует прошлое](/foldy/ru/docs/arima.md)

- [Найти недельный ритм в ошибках прогноза](/foldy/ru/docs/examples/forecast/changes.md)

[`ArimaOptions`](/foldy/ru/docs/reference/forecast/ArimaOptions.md) · [`Forecast.Drift`](/foldy/ru/docs/reference/forecast/Forecast.Drift.md) · [`Forecast.Holt`](/foldy/ru/docs/reference/forecast/Forecast.Holt.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md) · [`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`SeriesOptions`](/foldy/ru/docs/reference/forecast/SeriesOptions.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L49)
