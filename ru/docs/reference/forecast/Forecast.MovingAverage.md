# Forecast.MovingAverage

`@foldy/forecast` · function

Скользящее среднее. При обучении вычисляется среднее последних `window` наблюдений. Оно служит прогнозом на каждый будущий шаг. Нужно хотя бы одно полное окно.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
class Demand extends Forecast.MovingAverage("app/Demand", options) {}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.MovingAverage("lab/Demand", {
  ...daily, version: 1, window: 3,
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
[5,5]
```

## Поведение

Параметр `window` — целое от 1 до 4 294 967 295. При единице точка равна последнему наблюдению, оценка разброса внутри окна недоступна. Будущие прогнозы в окно не попадают. Член MA в ARIMA работает с инновациями.

## Обучение и ошибки

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

При обучении исполнитель фрейма читает проекцию, выбранная история хранится в памяти. Без `maxRows` верхней границы нет, превышение лимита даёт `Frame.OutputLimitExceeded`. Пустая или короткая история даёт `InsufficientData`. Ошибки и требования источника сохраняются.

Задайте непустой идентификатор и положительное безопасное целое `version`. При неверной идентичности `StatsError` выбрасывается при объявлении. Ошибка настроек может проявиться как исключение при первом чтении `Fitted` или как ошибка Effect при `fit` и `backtest`.

## Как получить прогноз

Выполните `yield* model.predict({ horizon })` для локального фрейма, затем прочитайте его через `Frame.collect` и `Frame.local`. Вызов `yield* model.total({ horizon })` даёт сумму с собственным интервалом. Статическим методам класса также нужен сервис `Current` этого класса.

Для интервалов предполагаются независимые нормальные инновации с постоянной дисперсией. Если масштаб ошибок оценить нельзя, `stdError`, `lower` и `upper` равны `null`. При нулевом масштабе границы совпадают. Прогнозы не округляются и не обрезаются.

## TypeScript

```ts
<const I extends string, const V extends number, const C extends ColumnSchemas>(id: I, options: Omit<SeriesOptions<C>, "time" | "value"> & { readonly time: Measurement<C>; readonly value: Measurement<C>; } & { readonly window: number; } & { readonly version: V; }): ForecastModel<I, V, RequiredColumns<C>, "movingAverage">
```

### Типы из сигнатуры

```ts
type Measurement<C extends ColumnSchemas> = Column<RequiredColumns<C>, number>;
```

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

- [Повторить семь воскресных заказов](/foldy/ru/docs/examples/forecast/backtest.md)

[`Forecast.Mean`](/foldy/ru/docs/reference/forecast/Forecast.Mean.md) · [`Forecast.Ses`](/foldy/ru/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.Arima`](/foldy/ru/docs/reference/forecast/Forecast.Arima.md) · [`BacktestOptions`](/foldy/ru/docs/reference/forecast/BacktestOptions.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`ForecastModel`](/foldy/ru/docs/reference/forecast/ForecastModel.md) · [`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`ColumnSchemas`](/foldy/ru/docs/reference/frame/adapter/ColumnSchemas.md) · [`SeriesOptions`](/foldy/ru/docs/reference/forecast/SeriesOptions.md) · [`Column`](/foldy/ru/docs/reference/stats/Column.md) · [`RequiredColumns`](/foldy/ru/docs/reference/frame/adapter/RequiredColumns.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L39)
