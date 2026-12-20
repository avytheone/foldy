# SeasonalOptions

`@foldy/forecast` · type

Параметр `period` считает наблюдения в цикле независимо от единицы времени. Допустимо целое от 2 до 4 294 967 295. Для недельного цикла на дневной сетке задайте 7. Пропущенный день нарушает сетку.

```ts
import type { SeasonalOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface SeasonalOptions {
    readonly period: number;
}
```

- [`SeasonalOptions.period`](/foldy/ru/docs/reference/forecast/SeasonalOptions/#member-period) — Число наблюдений в полном сезонном цикле. Целое от 2 до 4 294 967 295.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type SeasonalOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { period: 2 } satisfies SeasonalOptions
class Demand extends Forecast.SeasonalNaive("lab/Demand", {
  ...daily, version: 1, ...tuning,
}) {}

const read = Effect.gen(function* () {
  const model = yield* Demand.fit(data)
  const future = yield* model.predict({ horizon: 2 })
  const rows = yield* Frame.collect(future)
  return rows.map(row => Number(row.prediction.toFixed(2)))
})
const result = await Effect.runPromise(read.pipe(Effect.provide(Frame.local)))
console.log(JSON.stringify(result))
```

Результат

```json
[4,6]
```

## См. также

- [Сколько копий Relay заказать?](/foldy/ru/docs/forecast.md)

[`Forecast.SeasonalNaive`](/foldy/ru/docs/reference/forecast/Forecast.SeasonalNaive.md) · [`Forecast.HoltWinters`](/foldy/ru/docs/reference/forecast/Forecast.HoltWinters.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L63)
