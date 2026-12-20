# Forecast.backtest

`@foldy/forecast` · function

Повторяет прогноз от последовательных границ времени. Читает историю один раз, заново обучает модель в каждой точке и сравнивает с исключёнными из этого обучения будущими наблюдениями. Учитываются полные горизонты.

```ts
import { Forecast } from "@foldy/forecast"
```

```text
Forecast.backtest(data, Demand, options)
data.pipe(Forecast.backtest(Demand, options))
Demand.backtest(data, options)
```

Результат `Analysis<Backtest, E, R>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

### Внутри pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type BacktestOptions, type Backtest } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}

const read = Effect.gen(function* () {
  const options: BacktestOptions = { initial: 3, horizon: 2 }
  const report: Backtest = yield* data.pipe(
    Forecast.backtest(Demand, options),
  )
  return {
    folds: report.folds, points: report.metrics.n,
    mae: report.metrics.mae, totals: report.totalMetrics.n,
    byLead: report.byHorizon.map(row => row.mae),
  }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

### Прямой вызов

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type BacktestOptions, type Backtest } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.Naive("lab/Demand", {
  ...daily, version: 1,
}) {}

const read = Effect.gen(function* () {
  const options: BacktestOptions = { initial: 3, horizon: 2 }
  const report: Backtest = yield* Forecast.backtest(data, Demand, options)
  return {
    folds: report.folds, points: report.metrics.n,
    mae: report.metrics.mae, totals: report.totalMetrics.n,
    byLead: report.byHorizon.map(row => row.mae),
  }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

### Результат обоих вариантов

```json
{"folds":2,"points":4,"mae":1.25,"totals":2,"byLead":[1.5,1]}
```

## Что попадает в обучение

Первый прогноз строится после `initial` строк. Время последней из них даёт `origin`. Проверяем следующие `horizon` наблюдений. Сдвиг задаёт `stride`, по умолчанию 1. История по умолчанию растёт. Чтобы исключить старые наблюдения, оставляйте последние `window` строк. Окно должно помещаться в начальную историю и удовлетворять минимуму модели.

Для n строк число проверок равно `1 + floor((n - initial - horizon) / stride)`. Меньше `initial + horizon` строк дают `InsufficientData`. При перекрытии горизонтов одна дата участвует на разных шагах. Разделить эти задачи позволяет `byHorizon`.

## Какие ошибки считать

Положительная ошибка означает заниженный прогноз. Поле `metrics` оценивает точки, `totalMetrics` — сумму в каждом прогнозе. Большой промах сегодня может компенсироваться противоположным промахом завтра. Учитывайте обе оценки, когда важны сроки и объём запаса.

Лаг `scalePeriod` по умолчанию равен 1. Поле `mase` есть только в `metrics` и `byHorizon`. Знаменатель оценивается на каждом обучающем отрезке. Случай отсутствующего масштаба описан в `Accuracy`.

## Исполнение и ограничения

Поле `requires` перечисляет декодированные столбцы. Выберите конечные числа `time` и `value` оптиками или выражениями. Обучение сортирует по времени и требует уникальные ключи с положительным конечным шагом `step`, по умолчанию 1. Пропуски, дубликаты и разрывы дают `InvalidObservation`.

При обучении исполнитель фрейма читает проекцию, выбранная история хранится в памяти. Без `maxRows` верхней границы нет, превышение лимита даёт `Frame.OutputLimitExceeded`. Пустая или короткая история даёт `InsufficientData`. Ошибки и требования источника сохраняются.

Активная модель не нужна. Отчёт хранит `folds * horizon` точек и одну сумму для каждой проверки. Ограничьте затраты через `maxPredictions`. При превышении лимита возникает `InvalidArgument` до обучения моделей. Фреймы отчёта читайте через `Frame.local`.

## TypeScript

Перегрузка 1

```ts
<A extends object>(model: Testable<A>, options: BacktestOptions): <E, R>(frame: Frame<A, E, R>) => Analysis<Backtest, E, R>
```

Перегрузка 2

```ts
<A extends object, E, R>(frame: Frame<A, E, R>, model: Testable<A>, options: BacktestOptions): Analysis<Backtest, E, R>
```

### Типы из сигнатуры

```ts
interface Testable<A extends object> {
    readonly backtest: <E, R>(frame: Frame<A, E, R>, options: BacktestOptions) => Analysis<Backtest, E, R>;
}
```

## См. также

- [Сравнить прогноз с простым правилом](/foldy/ru/docs/evaluate-forecast.md)

- [Повторить семь воскресных заказов](/foldy/ru/docs/examples/forecast/backtest.md)

[`BacktestOptions`](/foldy/ru/docs/reference/forecast/BacktestOptions.md) · [`Backtest`](/foldy/ru/docs/reference/forecast/Backtest.md) · [`CheckedPrediction`](/foldy/ru/docs/reference/forecast/CheckedPrediction.md) · [`CheckedTotal`](/foldy/ru/docs/reference/forecast/CheckedTotal.md) · [`Accuracy`](/foldy/ru/docs/reference/forecast/Accuracy.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Forecast.MovingAverage`](/foldy/ru/docs/reference/forecast/Forecast.MovingAverage.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md) · [`Analysis`](/foldy/ru/docs/reference/stats/Analysis.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L62)
