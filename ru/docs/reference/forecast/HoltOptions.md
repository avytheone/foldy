# HoltOptions

`@foldy/forecast` · type

Параметр `alpha` обновляет уровень, `beta` — наклон. Коэффициент затухания `damping` по умолчанию равен 1 и лежит в (0, 1]. Задайте число меньше 1 для ослабления вклада тренда на дальних горизонтах.

```ts
import type { HoltOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface HoltOptions extends SesOptions {
    readonly beta?: number;
    readonly damping?: number;
}
```

```ts
alpha?: number
```

- [`HoltOptions.alpha`](/foldy/ru/docs/reference/forecast/HoltOptions/#member-alpha) — Вес уровня от 0 до 1. Если опустить, он подбирается по ошибкам на один шаг.
- [`HoltOptions.beta`](/foldy/ru/docs/reference/forecast/HoltOptions/#member-beta) — Вес тренда β* от 0 до 1. К наклону после затухания прибавляется `alpha * beta * error`. При отсутствии подбирается автоматически.
- [`HoltOptions.damping`](/foldy/ru/docs/reference/forecast/HoltOptions/#member-damping) — Множитель тренда в интервале (0, 1]. Значения меньше единицы постепенно ослабляют вклад тренда. По умолчанию `1`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type HoltOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { alpha: 0.5, beta: 0.5 } satisfies HoltOptions
class Demand extends Forecast.Holt("lab/Demand", {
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
[6.37,6.91]
```

## Поведение

Веса лежат в [0, 1]. Пропущенные веса подбирает детерминированный локальный поиск, минимизируя квадраты одношаговых ошибок после инициализации. При расчёте интервалов параметры считаются фиксированными. Оцените выбор на более поздних наблюдениях.

## См. также

- [Откуда берётся субботний пик](/foldy/ru/docs/smoothing.md)

[`Forecast.Holt`](/foldy/ru/docs/reference/forecast/Forecast.Holt.md) · [`SesOptions`](/foldy/ru/docs/reference/forecast/SesOptions.md) · [`HoltWintersOptions`](/foldy/ru/docs/reference/forecast/HoltWintersOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L57)
