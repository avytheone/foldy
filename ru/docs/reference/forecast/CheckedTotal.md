# CheckedTotal

`@foldy/forecast` · type

Исторический прогноз суммы с полями `origin`, `trainSize`, наблюдаемым итогом `actual` и знаковой ошибкой `actual - prediction`. Разнонаправленные ошибки внутри горизонта могут компенсироваться.

```ts
import type { CheckedTotal } from "@foldy/forecast"
```

## TypeScript

```ts
interface CheckedTotal extends ForecastTotal, Checked {
}
```

```ts
startTime: number
endTime: number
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

- [`CheckedTotal.startTime`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-startTime) — Первый ключ времени в сумме. Это шаг сразу за обучающим рядом.
- [`CheckedTotal.endTime`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-endTime) — Последний ключ времени в сумме, включительно.
- [`CheckedTotal.horizon`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-horizon) — Число последовательных наблюдений в прогнозируемой сумме.
- [`CheckedTotal.prediction`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-prediction) — Сумма точечных прогнозов за весь заданный горизонт.
- [`CheckedTotal.stdError`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-stdError) — Масштаб ошибки суммы. Одно возмущение может повлиять на несколько шагов, поэтому простое сложение дисперсий может дать неверный ответ. Без оценки масштаба равен `null`.
- [`CheckedTotal.confidence`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-confidence) — Заданный номинальный уровень прогнозного интервала. Фактическое покрытие проверяют на отложенных наблюдениях.
- [`CheckedTotal.lower`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-lower) — Из прогноза вычитается произведение нормального квантиля и `stdError`. Даже для счётчиков граница может быть отрицательной. Без оценки масштаба равна `null`.
- [`CheckedTotal.upper`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-upper) — К прогнозу прибавляется та же поправка. При нулевой стандартной ошибке обе границы совпадают с прогнозом.
- [`CheckedTotal.origin`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-origin) — Последний ключ времени, вошедший в окно обучения. Все прогнозируемые значения относятся к более поздним ключам.
- [`CheckedTotal.trainSize`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-trainSize) — Сколько наблюдений получила модель при обучении. При фиксированном `window` их может быть меньше, чем `initial`.
- [`CheckedTotal.error`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-error) — Факт минус прогноз. При положительной ошибке модель занизила прогноз.
- [`CheckedTotal.actual`](/foldy/ru/docs/reference/forecast/CheckedTotal/#member-actual) — Сумма отложенных наблюдений от `startTime` до `endTime` включительно.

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

[`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`ForecastTotal`](/foldy/ru/docs/reference/forecast/ForecastTotal.md) · [`ErrorMetrics`](/foldy/ru/docs/reference/forecast/ErrorMetrics.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/backtest.ts#L22)
