# Сравнить прогноз с простым правилом

В мастерской чередуются тихие и загруженные смены. После каждой второй смены нужно оценить объём работы на две следующие. Что лучше — дважды повторить последнее наблюдение или повторить последнюю пару? После [настройки](/foldy/ru/docs/start.md) сохраните файл `compare.ts` и выполните `bun compare.ts`.

## Задайте одинаковые периоды проверки

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

const shifts = [2, 8, 3, 9, 4, 10, 5, 11]
const history = Frame.fromRows(shifts.map((jobs, i) => ({ shift: i + 1, jobs })))
const data = Forecast.series({
  requires: { shift: Schema.Number, jobs: Schema.Number },
  time: $ => $.shift,
  value: $ => $.jobs,
})
class Last extends Forecast.Naive("jobs/Last", { ...data, version: 1 }) {}
class Cycle extends Forecast.SeasonalNaive("jobs/Cycle", {
  ...data, version: 1, period: 2,
}) {}

const schedule = { initial: 4, horizon: 2, stride: 2, scalePeriod: 2 }
const run = Effect.forEach([Last, Cycle], model => Effect.gen(function* () {
  const { metrics, totalMetrics } = yield* Forecast.backtest(history, model, schedule)
  return { shift: metrics.mae, pair: totalMetrics.mae, scaled: metrics.mase }
}))
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
[{"shift":3,"pair":4,"scaled":3},{"shift":1,"pair":2,"scaled":1}]
```

Первая строка относится к `Last`, вторая к `Cycle`. Оба метода видят смены 1–4 и прогнозируют 5–6. Затем им становятся доступны фактические результаты, и они заново обучаются на сменах 1–6 для прогноза на 7–8. Благодаря единому расписанию ошибки сопоставимы.

| После смены 4 | Прогноз | Факт | Абсолютные ошибки | Абсолютная ошибка суммы |
| --- | --- | --- | --- | --- |
| Последнее значение | 9, 9 | 4, 10 | 5 и 1 | 4 |
| Последняя пара | 3, 9 | 4, 10 | 1 и 1 | 2 |

После смены 6 ошибки получаются такими же. По всем четырём прогнозам средние абсолютные ошибки на смену равны 3 и 1. Для последнего значения ошибки разного знака отчасти компенсируются в сумме. При планировании каждой смены смотрите на `metrics.mae`, при закупке материалов сразу на две — на `totalMetrics.mae`.

## Разберитесь с масштабом

При `scalePeriod: 2` масштаб определяется средним абсолютным изменением между однотипными сменами в обучающем окне. Здесь каждое такое изменение равно одному заданию. После деления на единицу абсолютные ошибки остаются прежними. Масштабированная метрика MASE есть в `metrics` и `byHorizon`. При нулевом или неопределённом знаменателе ожидайте `null`. Единица означает равенство ошибки на проверке и масштаба на обучении. По ней нельзя заключить, что два кандидата сыграли вничью.

## Проверьте выбор до внедрения

На этом коротком ряду оставим кандидатом `Cycle`. Соберите больше смен и проверьте зафиксированное правило на более поздних данных, которые не участвовали в выборе. При подготовке признаков и заполнении пропусков используйте лишь сведения, доступные к моменту прогноза. Foldy требует уникальных числовых меток с постоянным шагом. Закрытая смена и потерянная запись имеют разный смысл. [Разберитесь с пропусками](/foldy/ru/docs/missing-values.md) до обучения.

## Найдите пропущенный день

Пропуск в ячейке и отсутствие всей строки требуют разных действий. Если вторника нет, у `expr.fillNull` нет и ячейки для подстановки. В этом дневном ряду за первым днём сразу идёт третий.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"

class Last extends Forecast.Naive("jobs/GridCheck", {
  version: 1,
  requires: { day: Schema.Number, jobs: Schema.Number },
  time: $ => $.day,
  value: $ => $.jobs,
}) {}
const partial = Frame.fromRows([{ day: 1, jobs: 2 }, { day: 3, jobs: 5 }])
const check = Last.fit(partial).pipe(
  Effect.as("ready"),
  Effect.catchTag("StatsError", e => e.reason === "InvalidObservation"
    ? Effect.succeed("check calendar and values")
    : Effect.fail(e)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(check)))
```

```json
"check calendar and values"
```

Причиной отказа также могут быть повтор метки времени или неконечное значение. Сверьте исходные ключи с календарём. По возможности восстановите запись из источника. Подставляйте ноль только при уверенности, что в мастерской не было заданий. Сквозная перенумерация сдвинет среду на место вторника и изменит смысл всех последующих прогнозов.

Для меняющегося источника проводите оба расчёта на [едином снимке](/foldy/ru/docs/streams-and-snapshots.md). Более длинное сравнение девяти методов и их интервалов есть в [уроке о семи заказах](/foldy/ru/docs/backtesting.md).

## API в коде

[`Frame.fromRows`](/foldy/ru/docs/reference/frame/Frame.fromRows.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Forecast.Naive`](/foldy/ru/docs/reference/forecast/Forecast.Naive.md) · [`Forecast.SeasonalNaive`](/foldy/ru/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.backtest`](/foldy/ru/docs/reference/forecast/Forecast.backtest.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
