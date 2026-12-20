# Accuracy

`@foldy/forecast` · type

К метрикам точек добавляется MASE. Каждая абсолютная ошибка делится на средний модуль изменения через `scalePeriod` шагов в соответствующей обучающей истории. Затем отношения усредняются.

```ts
import type { Accuracy } from "@foldy/forecast"
```

## TypeScript

```ts
interface Accuracy extends ErrorMetrics {
    readonly mase: number | null;
}
```

```ts
n: number
mae: number
rmse: number
bias: number
intervals: number
coverage: number | null
```

- [`Accuracy.n`](/foldy/ru/docs/reference/forecast/Accuracy/#member-n) — Число ошибок в расчёте. При пересечении проверочных горизонтов (`stride < horizon`) один ключ времени может несколько раз повлиять на общую оценку.
- [`Accuracy.mae`](/foldy/ru/docs/reference/forecast/Accuracy/#member-mae) — Среднее модулей ошибок в единицах прогнозируемой величины.
- [`Accuracy.rmse`](/foldy/ru/docs/reference/forecast/Accuracy/#member-rmse) — Корень из среднего квадрата ошибки. Крупные промахи влияют на него сильнее, чем на MAE.
- [`Accuracy.bias`](/foldy/ru/docs/reference/forecast/Accuracy/#member-bias) — Средняя ошибка со знаком. Положительное значение говорит о занижении прогноза в среднем. Ошибки разных знаков могут компенсировать друг друга.
- [`Accuracy.intervals`](/foldy/ru/docs/reference/forecast/Accuracy/#member-intervals) — Число строк с обеими границами интервала. Это знаменатель при расчёте покрытия.
- [`Accuracy.coverage`](/foldy/ru/docs/reference/forecast/Accuracy/#member-coverage) — Доля доступных интервалов, в которые попал факт, включая совпадения с границами. При `intervals`, равном нулю, вернётся `null`.
- [`Accuracy.mase`](/foldy/ru/docs/reference/forecast/Accuracy/#member-mase) — Среднее модулей ошибок после деления каждого на свой масштаб. Если хотя бы один масштаб недоступен, MASE для всего расчёта равна `null`. Значение ниже 1 указывает, что в среднем нормированная ошибка меньше ориентира по обучающим данным.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type Accuracy, type ErrorMetrics } from "@foldy/forecast"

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
  const report = yield* Demand.backtest(data, { initial: 3, horizon: 2 })
  const daily: Accuracy = report.metrics
  const total: ErrorMetrics = report.totalMetrics
  return { daily: daily.mae, scaled: daily.mase?.toFixed(2), total: total.mae }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
{"daily":1.25,"scaled":"0.80","total":1.5}
```

## Поведение

Если хотя бы один участвующий масштаб отсутствует или равен нулю, `mase` равна `null`. Значение меньше 1 означает в среднем меньшие ошибки относительно масштаба на обучении. Сравнение с прогнозом базового метода на отложенных данных проведите отдельно.

## См. также

- [Сравнить прогноз с простым правилом](/foldy/ru/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`ErrorMetrics`](/foldy/ru/docs/reference/forecast/ErrorMetrics.md) · [`CheckedPrediction`](/foldy/ru/docs/reference/forecast/CheckedPrediction.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L37)
