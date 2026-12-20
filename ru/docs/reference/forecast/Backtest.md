# Backtest

`@foldy/forecast` · type

Поле `folds` считает точки начала прогнозов. Поле `metrics` оценивает все точки, `byHorizon` группирует их по шагу, `totalMetrics` оценивает одну сумму на прогноз. В локальных фреймах `predictions` и `totals` можно найти периоды, повлиявшие на средние.

```ts
import type { Backtest } from "@foldy/forecast"
```

## TypeScript

```ts
interface Backtest {
    readonly folds: number;
    readonly metrics: Accuracy;
    readonly totalMetrics: ErrorMetrics;
    readonly totals: Frame<CheckedTotal>;
    readonly byHorizon: readonly (Accuracy & {
        readonly horizon: number;
    })[];
    readonly predictions: Frame<CheckedPrediction>;
}
```

- [`Backtest.folds`](/foldy/ru/docs/reference/forecast/Backtest/#member-folds) — Число границ обучения с полным горизонтом проверки. Для n наблюдений равно `floor((n - initial - horizon) / stride) + 1`.
- [`Backtest.metrics`](/foldy/ru/docs/reference/forecast/Backtest/#member-metrics) — Общая оценка по всем ошибкам на каждом шаге. Значение `metrics.n` должно равняться `folds × horizon`.
- [`Backtest.totalMetrics`](/foldy/ru/docs/reference/forecast/Backtest/#member-totalMetrics) — Оценка ошибок сумм, по одной сумме на границу. Для еженедельных заказов по дневным данным задайте `horizon: 7` и `stride: 7`, а первую границу согласуйте с днём заказа.
- [`Backtest.byHorizon`](/foldy/ru/docs/reference/forecast/Backtest/#member-byHorizon) — Массив по возрастанию номера шага. Первый элемент оценивает все прогнозы на один шаг, в том числе с поздних границ.
- [`Backtest.predictions`](/foldy/ru/docs/reference/forecast/Backtest/#member-predictions) — Локальный фрейм со строкой `CheckedPrediction` на каждую пару границы и шага. Для ключа нужны и `origin`, и `horizon`.
- [`Backtest.totals`](/foldy/ru/docs/reference/forecast/Backtest/#member-totals) — Локальный фрейм с одной строкой `CheckedTotal` на границу. Ошибки разных знаков внутри горизонта могут компенсироваться в сумме.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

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

Результат

```json
{"folds":2,"points":4,"mae":1.25,"totals":2,"byLead":[1.5,1]}
```

## См. также

- [Сравнить прогноз с простым правилом](/foldy/ru/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`Accuracy`](/foldy/ru/docs/reference/forecast/Accuracy.md) · [`ErrorMetrics`](/foldy/ru/docs/reference/forecast/ErrorMetrics.md) · [`CheckedPrediction`](/foldy/ru/docs/reference/forecast/CheckedPrediction.md) · [`CheckedTotal`](/foldy/ru/docs/reference/forecast/CheckedTotal.md) · [`Frame`](/foldy/ru/docs/reference/frame/Frame.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L42)
