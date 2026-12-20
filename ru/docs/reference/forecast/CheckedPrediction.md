# CheckedPrediction

`@foldy/forecast` · type

Один шаг от исторической точки `origin`, последнего времени обучения. Поле `trainSize` считает использованные строки. Поле `error` равно факту минус прогноз. Деление модуля ошибки на масштаб обучающего отрезка даёт `scaledAbsoluteError`, при отсутствии масштаба получается `null`.

```ts
import type { CheckedPrediction } from "@foldy/forecast"
```

## TypeScript

```ts
interface CheckedPrediction extends Prediction, Checked {
    readonly scaledAbsoluteError: number | null;
}
```

```ts
time: number
horizon: number
prediction: number
confidence: number
stdError: number | null
lower: number | null
upper: number | null
origin: number
trainSize: number
actual: number
error: number
```

- [`CheckedPrediction.time`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-time) — Числовой ключ прогнозируемого наблюдения. При проверке на истории берётся исходный ключ отложенной строки.
- [`CheckedPrediction.horizon`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-horizon) — Номер шага от единицы. Значение 2 обозначает второе наблюдение после границы обучения.
- [`CheckedPrediction.prediction`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-prediction) — Точечный прогноз на этот шаг в единицах исходной величины.
- [`CheckedPrediction.stdError`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-stdError) — Расчётный масштаб ошибки на данном шаге или `null` без оценки масштаба остатков. Рост ошибки по мере удаления от границы зависит от метода.
- [`CheckedPrediction.confidence`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-confidence) — Заданный номинальный уровень прогнозного интервала. Фактическое покрытие проверяют на отложенных наблюдениях.
- [`CheckedPrediction.lower`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-lower) — Из прогноза вычитается произведение нормального квантиля и `stdError`. Даже для счётчиков граница может быть отрицательной. Без оценки масштаба равна `null`.
- [`CheckedPrediction.upper`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-upper) — К прогнозу прибавляется та же поправка. При нулевой стандартной ошибке обе границы совпадают с прогнозом.
- [`CheckedPrediction.origin`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-origin) — Последний ключ времени, вошедший в окно обучения. Все прогнозируемые значения относятся к более поздним ключам.
- [`CheckedPrediction.trainSize`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-trainSize) — Сколько наблюдений получила модель при обучении. При фиксированном `window` их может быть меньше, чем `initial`.
- [`CheckedPrediction.error`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-error) — Факт минус прогноз. При положительной ошибке модель занизила прогноз.
- [`CheckedPrediction.actual`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-actual) — Отложенное наблюдение с этим ключом времени.
- [`CheckedPrediction.scaledAbsoluteError`](/foldy/ru/docs/reference/forecast/CheckedPrediction/#member-scaledAbsoluteError) — Модуль ошибки, делённый на средний модуль разности с лагом `scalePeriod` по всему обучающему отрезку для этой границы. Без пар или при нулевом знаменателе равен `null`.

### Типы из сигнатуры

```ts
interface Checked {
    readonly origin: number;
    readonly trainSize: number;
    readonly actual: number;
    readonly error: number;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type CheckedPrediction, type CheckedTotal } from "@foldy/forecast"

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
  const points: readonly CheckedPrediction[] = yield* Frame.collect(report.predictions)
  const totals: readonly CheckedTotal[] = yield* Frame.collect(report.totals)
  return {
    points: points.map(row => [row.origin, row.horizon, row.error]),
    totals: totals.map(row => [row.origin, row.error]),
  }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
{"points":[[3,1,2],[3,2,1],[4,1,-1],[4,2,1]],"totals":[[3,3],[4,0]]}
```

## См. также

- [Сравнить прогноз с простым правилом](/foldy/ru/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`Prediction`](/foldy/ru/docs/reference/forecast/Prediction.md) · [`Accuracy`](/foldy/ru/docs/reference/forecast/Accuracy.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L23)
