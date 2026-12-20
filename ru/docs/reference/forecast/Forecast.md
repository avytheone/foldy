# Forecast

`@foldy/forecast` · namespace

Объявляет, обучает и проверяет прогнозы одного регулярного числового ряда. Начните с ориентира по последнему значению. Сравните более сложные методы на тех же будущих периодах.

```ts
import { Forecast } from "@foldy/forecast"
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
class Demand extends Forecast.Mean("lab/Demand", {
  ...daily, version: 1,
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
[4,4]
```

## Поведение

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

При обучении исполнитель фрейма читает проекцию, выбранная история хранится в памяти. Без `maxRows` верхней границы нет, превышение лимита даёт `Frame.OutputLimitExceeded`. Пустая или короткая история даёт `InsufficientData`. Ошибки и требования источника сохраняются.

Выполните `yield* model.predict({ horizon })` для локального фрейма, затем прочитайте его через `Frame.collect` и `Frame.local`. Вызов `yield* model.total({ horizon })` даёт сумму с собственным интервалом. Статическим методам класса также нужен сервис `Current` этого класса.

## TypeScript

[`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Forecast.Mean`](/foldy/ru/docs/reference/forecast/Forecast.Mean.md) · [`Forecast.Naive`](/foldy/ru/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.Drift`](/foldy/ru/docs/reference/forecast/Forecast.Drift.md) · [`Forecast.MovingAverage`](/foldy/ru/docs/reference/forecast/Forecast.MovingAverage.md) · [`Forecast.SeasonalNaive`](/foldy/ru/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.Ses`](/foldy/ru/docs/reference/forecast/Forecast.Ses.md) · [`Forecast.Holt`](/foldy/ru/docs/reference/forecast/Forecast.Holt.md) · [`Forecast.HoltWinters`](/foldy/ru/docs/reference/forecast/Forecast.HoltWinters.md) · [`Forecast.Arima`](/foldy/ru/docs/reference/forecast/Forecast.Arima.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md)

## См. также

- [Справочник Forecast](/foldy/ru/docs/forecast-api.md)

[`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Forecast.Naive`](/foldy/ru/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/index.ts#L29)
