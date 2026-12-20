# SesOptions

`@foldy/forecast` · type

Задайте `alpha`, чтобы управлять влиянием наблюдения на уровень. При `alpha: 0.25` в обновлённый уровень входит четверть последней ошибки.

```ts
import type { SesOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface SesOptions {
    readonly alpha?: number;
}
```

- [`SesOptions.alpha`](/foldy/ru/docs/reference/forecast/SesOptions/#member-alpha) — Вес уровня от 0 до 1. Если опустить, он подбирается по ошибкам на один шаг.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type SesOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { alpha: 0.5 } satisfies SesOptions
class Demand extends Forecast.Ses("lab/Demand", {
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
[5,5]
```

## Поведение

Веса лежат в [0, 1]. Пропущенные веса подбирает детерминированный локальный поиск, минимизируя квадраты одношаговых ошибок после инициализации. При расчёте интервалов параметры считаются фиксированными. Оцените выбор на более поздних наблюдениях.

## См. также

- [Откуда берётся субботний пик](/foldy/ru/docs/smoothing.md)

[`Forecast.Ses`](/foldy/ru/docs/reference/forecast/Forecast.Ses.md) · [`HoltOptions`](/foldy/ru/docs/reference/forecast/HoltOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L53)
