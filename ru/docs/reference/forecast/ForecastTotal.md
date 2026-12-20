# ForecastTotal

`@foldy/forecast` · type

Сумма за весь горизонт от первой будущей точки до `endTime` включительно. В `prediction` хранится сумма. Её неопределённость учитывает общие для нескольких периодов возмущения. Сложение границ отдельных интервалов не учитывает такую зависимость.

```ts
import type { ForecastTotal } from "@foldy/forecast"
```

## TypeScript

```ts
interface ForecastTotal extends Interval {
    readonly startTime: number;
    readonly endTime: number;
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

- [`ForecastTotal.startTime`](/foldy/ru/docs/reference/forecast/ForecastTotal/#member-startTime) — Первый ключ времени в сумме. Это шаг сразу за обучающим рядом.
- [`ForecastTotal.endTime`](/foldy/ru/docs/reference/forecast/ForecastTotal/#member-endTime) — Последний ключ времени в сумме, включительно.
- [`ForecastTotal.horizon`](/foldy/ru/docs/reference/forecast/ForecastTotal/#member-horizon) — Число последовательных наблюдений в прогнозируемой сумме.
- [`ForecastTotal.prediction`](/foldy/ru/docs/reference/forecast/ForecastTotal/#member-prediction) — Сумма точечных прогнозов за весь заданный горизонт.
- [`ForecastTotal.stdError`](/foldy/ru/docs/reference/forecast/ForecastTotal/#member-stdError) — Масштаб ошибки суммы. Одно возмущение может повлиять на несколько шагов, поэтому простое сложение дисперсий может дать неверный ответ. Без оценки масштаба равен `null`.
- [`ForecastTotal.confidence`](/foldy/ru/docs/reference/forecast/ForecastTotal/#member-confidence) — Заданный номинальный уровень прогнозного интервала. Фактическое покрытие проверяют на отложенных наблюдениях.
- [`ForecastTotal.lower`](/foldy/ru/docs/reference/forecast/ForecastTotal/#member-lower) — Из прогноза вычитается произведение нормального квантиля и `stdError`. Даже для счётчиков граница может быть отрицательной. Без оценки масштаба равна `null`.
- [`ForecastTotal.upper`](/foldy/ru/docs/reference/forecast/ForecastTotal/#member-upper) — К прогнозу прибавляется та же поправка. При нулевой стандартной ошибке обе границы совпадают с прогнозом.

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
import { Forecast, type ForecastTotal } from "@foldy/forecast"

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
  const model = yield* data.pipe(Forecast.fit(Demand))
  const Json = Schema.fromJsonString(Demand.Fitted)
  const encoded = yield* Schema.encodeEffect(Json)(model)
  const restored = yield* Schema.decodeUnknownEffect(Json)(encoded)
  const total: ForecastTotal = yield* Demand.total({ horizon: 2 }).pipe(
    Effect.provideService(Demand.Current, restored),
  )
  return [restored.parameters.method, total.startTime, total.endTime, total.prediction]
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
["naive",7,8,12]
```

## Поведение

Выполните `yield* model.predict({ horizon })` для локального фрейма, затем прочитайте его через `Frame.collect` и `Frame.local`. Вызов `yield* model.total({ horizon })` даёт сумму с собственным интервалом. Статическим методам класса также нужен сервис `Current` этого класса.

Для интервалов предполагаются независимые нормальные инновации с постоянной дисперсией. Если масштаб ошибок оценить нельзя, `stdError`, `lower` и `upper` равны `null`. При нулевом масштабе границы совпадают. Прогнозы не округляются и не обрезаются.

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

[`FittedForecast`](/foldy/ru/docs/reference/forecast/FittedForecast.md) · [`Prediction`](/foldy/ru/docs/reference/forecast/Prediction.md) · [`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`CheckedTotal`](/foldy/ru/docs/reference/forecast/CheckedTotal.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/predict.ts#L24)
