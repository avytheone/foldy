# Prediction

`@foldy/forecast` · type

Одно будущее наблюдение. Поле `horizon` задаёт номер шага от единицы, `time` равно `lastTime + horizon * step`. Поле `prediction` содержит точечную оценку, `lower` и `upper` ограничивают центральный прогнозный интервал.

```ts
import type { Prediction } from "@foldy/forecast"
```

## TypeScript

```ts
interface Prediction extends Interval {
    readonly time: number;
    readonly horizon: number;
}
```

```ts
prediction: number
confidence: number
stdError: number | null
lower: number | null
upper: number | null
```

- [`Prediction.time`](/foldy/ru/docs/reference/forecast/Prediction/#member-time) — Числовой ключ прогнозируемого наблюдения. При проверке на истории берётся исходный ключ отложенной строки.
- [`Prediction.horizon`](/foldy/ru/docs/reference/forecast/Prediction/#member-horizon) — Номер шага от единицы. Значение 2 обозначает второе наблюдение после границы обучения.
- [`Prediction.prediction`](/foldy/ru/docs/reference/forecast/Prediction/#member-prediction) — Точечный прогноз на этот шаг в единицах исходной величины.
- [`Prediction.stdError`](/foldy/ru/docs/reference/forecast/Prediction/#member-stdError) — Расчётный масштаб ошибки на данном шаге или `null` без оценки масштаба остатков. Рост ошибки по мере удаления от границы зависит от метода.
- [`Prediction.confidence`](/foldy/ru/docs/reference/forecast/Prediction/#member-confidence) — Заданный номинальный уровень прогнозного интервала. Фактическое покрытие проверяют на отложенных наблюдениях.
- [`Prediction.lower`](/foldy/ru/docs/reference/forecast/Prediction/#member-lower) — Из прогноза вычитается произведение нормального квантиля и `stdError`. Даже для счётчиков граница может быть отрицательной. Без оценки масштаба равна `null`.
- [`Prediction.upper`](/foldy/ru/docs/reference/forecast/Prediction/#member-upper) — К прогнозу прибавляется та же поправка. При нулевой стандартной ошибке обе границы совпадают с прогнозом.

### Типы из сигнатуры

```ts
interface Interval {
    readonly prediction: number;
    readonly confidence: number;
    readonly stdError: number | null;
    readonly lower: number | null;
    readonly upper: number | null;
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type FittedForecast, type Prediction, type PredictOptions } from "@foldy/forecast"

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
  const model: FittedForecast<"lab/Demand", 1, "naive"> = yield* Demand.fit(data)
  const options: PredictOptions = { horizon: 2, confidence: 0.9 }
  const future = yield* model.predict(options)
  const rows: readonly Prediction[] = yield* Frame.collect(future)
  const total = yield* model.total(options)
  return { daily: rows.map(p => [p.time, p.horizon, p.prediction]), sum: total.prediction }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
{"daily":[[7,1,6],[8,2,6]],"sum":12}
```

## Поведение

Для интервалов предполагаются независимые нормальные инновации с постоянной дисперсией. Если масштаб ошибок оценить нельзя, `stdError`, `lower` и `upper` равны `null`. При нулевом масштабе границы совпадают. Прогнозы не округляются и не обрезаются.

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

[`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`FittedForecast`](/foldy/ru/docs/reference/forecast/FittedForecast.md) · [`ForecastTotal`](/foldy/ru/docs/reference/forecast/ForecastTotal.md) · [`CheckedPrediction`](/foldy/ru/docs/reference/forecast/CheckedPrediction.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/predict.ts#L17)
