# BacktestOptions

`@foldy/forecast` · type

Задайте границу первого обучения и горизонт. На каждой границе модель обучается по доступной истории, прогноз проверяется по следующим `horizon` наблюдениям. Все размеры и шаги — целые числа.

```ts
import type { BacktestOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface BacktestOptions extends PredictOptions {
    readonly initial: number;
    readonly stride?: number;
    readonly window?: number;
    readonly scalePeriod?: number;
    readonly maxPredictions?: number;
}
```

```ts
horizon: number
confidence?: number
```

- [`BacktestOptions.initial`](/foldy/ru/docs/reference/forecast/BacktestOptions/#member-initial) — Число наблюдений до первой проверяемой строки, от минимума модели до 4 294 967 295. При `initial: 4` обучение заканчивается на строке 4, проверка начинается со строки 5. Для неё нужен полный горизонт.
- [`BacktestOptions.stride`](/foldy/ru/docs/reference/forecast/BacktestOptions/#member-stride) — Сдвиг точки прогноза на число наблюдений от 1 до 4 294 967 295. При значении меньше `horizon` проверочные периоды пересекаются. По умолчанию `1`.
- [`BacktestOptions.window`](/foldy/ru/docs/reference/forecast/BacktestOptions/#member-window) — Без параметра история растёт. Иначе на обучение передаются последние строки в количестве от минимума модели до `initial`. Одноимённый параметр в `Forecast.MovingAverage` задаёт число значений для расчёта среднего.
- [`BacktestOptions.scalePeriod`](/foldy/ru/docs/reference/forecast/BacktestOptions/#member-scalePeriod) — Лаг эталонного прогноза в знаменателе MASE, от 1 до 4 294 967 295. Если в одном из обучающих окон нет пар на таком расстоянии или все разности в нём нулевые, общая MASE равна `null`. По умолчанию `1`.
- [`BacktestOptions.maxPredictions`](/foldy/ru/docs/reference/forecast/BacktestOptions/#member-maxPredictions) — Предел для `folds * horizon`, от 1 до 4 294 967 295. Превышение даёт `InvalidArgument`. По умолчанию `4294967295`.
- [`BacktestOptions.horizon`](/foldy/ru/docs/reference/forecast/BacktestOptions/#member-horizon) — Число будущих наблюдений, целое от 1 до 4 294 967 295. На недельной сетке горизонт 7 охватывает семь недель.
- [`BacktestOptions.confidence`](/foldy/ru/docs/reference/forecast/BacktestOptions/#member-confidence) — Уровень центрального прогнозного интервала, строго между 0 и 1. По умолчанию `0.95`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type BacktestOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
class Demand extends Forecast.MovingAverage("lab/Demand", {
  ...daily, version: 1, window: 2,
}) {}

const read = Effect.gen(function* () {
  const evaluate = (options: BacktestOptions) => Effect.gen(function* () {
    const report = yield* Demand.backtest(data, options)
    const rows = yield* Frame.collect(report.predictions)
    return {
      sizes: rows.map(row => row.trainSize),
      mae: report.metrics.mae,
      mase: report.metrics.mase,
    }
  })
  const schedule = { initial: 4, horizon: 1 }
  return {
    growing: yield* evaluate(schedule),
    fixed: yield* evaluate({ ...schedule, window: 2 }),
  }
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
{"growing":{"sizes":[4,5],"mae":0.75,"mase":0.5},"fixed":{"sizes":[2,2],"mae":0.75,"mase":0.75}}
```

## Поведение

В обоих расчётах скользящее среднее берётся по двум строкам. Сначала передаём модели четыре строки, затем пять. Повторяем проверку с обучающей историей ровно из двух строк. Последние два значения при каждой проверке совпадают, поэтому MAE одинакова. MASE меняется, потому что её знаменатель зависит от всей истории, переданной на обучение.

Пусть есть 12 строк, `initial: 6`, `horizon: 3` и `stride: 2`. Обучающие выборки заканчиваются на строках 6 и 8. После строки 10 осталось бы всего два наблюдения. Оставьте в `maxPredictions` место хотя бы для 6 точек прогноза. Лимит входных строк `maxRows` действует независимо.

## См. также

- [Сравнить прогноз с простым правилом](/foldy/ru/docs/evaluate-forecast.md)

[`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`PredictOptions`](/foldy/ru/docs/reference/forecast/PredictOptions.md) · [`Accuracy`](/foldy/ru/docs/reference/forecast/Accuracy.md) · [`Forecast.MovingAverage`](/foldy/ru/docs/reference/forecast/Forecast.MovingAverage.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L40)
