# Ограничить историю 70-м днём

Используйте одни и те же оптики для выборки, сводки и прогноза. По первым 70 дням модель предсказывает 33 копии на дни с 71-го по 77-й.

[Подготовка](/foldy/ru/docs/start.md). Запустите из корня репозитория.

```sh
bun packages/forecast/examples/week-11.ts
```

При копировании программы добавьте в тот же каталог следующие файлы.

- [relay.ts](/foldy/ru/docs/examples/forecast/relay.md)

[forecast/examples/week-11.ts](https://github.com/avytheone/foldy/blob/main/packages/forecast/examples/week-11.ts)

```ts
import { Forecast } from "@foldy/forecast"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Stats } from "@foldy/stats"
import { Effect, Schema } from "effect"
import { history } from "./relay.ts"

const Sale = Schema.Struct({ day: Schema.Int, copies: Schema.Int }).pipe(Selection.withOptics)
export const daily = Forecast.series({
  requires: Sale.fields,
  time: Sale.optic("day"),
  value: Sale.optic($ => $.copies),
})

// Sunday close. Keep all days through week 10, including days with zero sales.
const { time, value } = daily
export const through = (day: number) => Selection.where(time.when(t => t.lte(day))).select(time, value)
export const volume = Stats.describe(value)
export class Weekly extends Forecast.SeasonalNaive("side-b/Weekly", { ...daily, version: 1, period: 7 }) {}

export const week11 = Frame.withMaterialized(history.pipe(Frame.select(through(70))), sample =>
  Effect.gen(function*() {
    const { n, mean } = yield* sample.pipe(volume)
    const model = yield* sample.pipe(Forecast.fit(Weekly))
    const week = yield* model.total({ horizon: 7 })
    return { n, mean, from: week.startTime, to: week.endTime, expected: week.prediction }
  }),
)

if (import.meta.main) console.log(await Effect.runPromise(week11.pipe(Effect.provide(Frame.local))))
```

Временной ряд здесь — замеры одной величины через равные промежутки времени. Для первого прогноза повторите последнее значение. Если понедельники похожи друг на друга, попробуйте повторить прошлую неделю. С этим простым сезонным прогнозом удобно сравнивать более сложные модели.

[Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

## API в коде

[`Selection.withOptics`](/foldy/ru/docs/reference/frame/selection/Selection.withOptics.md) · [`Forecast.series`](/foldy/ru/docs/reference/forecast/Forecast.series.md) · [`Selection.where`](/foldy/ru/docs/reference/frame/selection/Selection.where.md) · [`field.when`](/foldy/ru/docs/reference/frame/field.when.md) · [`expr.lte`](/foldy/ru/docs/reference/frame/expr.lte.md) · [`condition.select`](/foldy/ru/docs/reference/frame/selection/condition.select.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Forecast.SeasonalNaive`](/foldy/ru/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Frame.withMaterialized`](/foldy/ru/docs/reference/frame/Frame.withMaterialized.md) · [`Frame.select`](/foldy/ru/docs/reference/frame/Frame.select.md) · [`Forecast.fit`](/foldy/ru/docs/reference/forecast/Forecast.fit.md) · [`Frame.local`](/foldy/ru/docs/reference/frame/Frame.local.md)
