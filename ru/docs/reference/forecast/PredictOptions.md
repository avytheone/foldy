# PredictOptions

`@foldy/forecast` · type

Задайте горизонт и уровень прогнозного интервала. Неверные настройки дают `InvalidArgument`.

```ts
import type { PredictOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface PredictOptions {
    readonly horizon: number;
    readonly confidence?: number;
}
```

- [`PredictOptions.horizon`](/foldy/ru/docs/reference/forecast/PredictOptions/#member-horizon) — Число будущих наблюдений, целое от 1 до 4 294 967 295. На недельной сетке горизонт 7 охватывает семь недель.
- [`PredictOptions.confidence`](/foldy/ru/docs/reference/forecast/PredictOptions/#member-confidence) — Уровень центрального прогнозного интервала, строго между 0 и 1. По умолчанию `0.95`.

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

Память под строки прогноза растёт пропорционально горизонту. Если для будущих числовых ключей невозможно представить заданный шаг, возникает `NumericRange`. Когда важна только сумма, используйте `total`.

Для интервалов предполагаются независимые нормальные инновации с постоянной дисперсией. Если масштаб ошибок оценить нельзя, `stdError`, `lower` и `upper` равны `null`. При нулевом масштабе границы совпадают. Прогнозы не округляются и не обрезаются.

## См. также

- [Справочник Forecast](/foldy/ru/docs/forecast-api.md)

[`Prediction`](/foldy/ru/docs/reference/forecast/Prediction.md) · [`ForecastTotal`](/foldy/ru/docs/reference/forecast/ForecastTotal.md) · [`BacktestOptions`](/foldy/ru/docs/reference/forecast/BacktestOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L33)
