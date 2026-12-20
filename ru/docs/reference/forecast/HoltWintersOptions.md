# HoltWintersOptions

`@foldy/forecast` · type

Задайте длину цикла и при необходимости сезонный вес `gamma`. Соблюдайте `alpha + gamma <= 1`. Превышение границы даёт `InvalidArgument`.

```ts
import type { HoltWintersOptions } from "@foldy/forecast"
```

## TypeScript

```ts
interface HoltWintersOptions extends HoltOptions, SeasonalOptions {
    readonly gamma?: number;
}
```

```ts
beta?: number
damping?: number
alpha?: number
period: number
```

- [`HoltWintersOptions.alpha`](/foldy/ru/docs/reference/forecast/HoltWintersOptions/#member-alpha) — Вес уровня от 0 до 1. Если опустить, он подбирается по ошибкам на один шаг.
- [`HoltWintersOptions.beta`](/foldy/ru/docs/reference/forecast/HoltWintersOptions/#member-beta) — Вес тренда β* от 0 до 1. К наклону после затухания прибавляется `alpha * beta * error`. При отсутствии подбирается автоматически.
- [`HoltWintersOptions.damping`](/foldy/ru/docs/reference/forecast/HoltWintersOptions/#member-damping) — Множитель тренда в интервале (0, 1]. Значения меньше единицы постепенно ослабляют вклад тренда. По умолчанию `1`.
- [`HoltWintersOptions.period`](/foldy/ru/docs/reference/forecast/HoltWintersOptions/#member-period) — Число наблюдений в полном сезонном цикле. Целое от 2 до 4 294 967 295.
- [`HoltWintersOptions.gamma`](/foldy/ru/docs/reference/forecast/HoltWintersOptions/#member-gamma) — Сезонный вес. Задайте число от 0 до `1 - alpha` или оставьте автоматический подбор.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast, type HoltWintersOptions } from "@foldy/forecast"

const daily = Forecast.series({
  requires: { day: Schema.Number, units: Schema.Number },
  time: $ => $.day, value: $ => $.units,
})
const data = Frame.fromRows(
  [2, 4, 3, 5, 4, 6].map((units, i) => ({ day: i + 1, units })),
)
const tuning = { period: 2, alpha: 0.4, beta: 0.1, gamma: 0.2 } satisfies HoltWintersOptions
class Demand extends Forecast.HoltWinters("lab/Demand", {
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
[5,7]
```

## Поведение

Параметр `period` считает наблюдения в цикле независимо от единицы времени. Допустимо целое от 2 до 4 294 967 295. Для недельного цикла на дневной сетке задайте 7. Пропущенный день нарушает сетку.

Параметр `alpha` обновляет уровень, `beta` — наклон. Коэффициент затухания `damping` по умолчанию равен 1 и лежит в (0, 1]. Задайте число меньше 1 для ослабления вклада тренда на дальних горизонтах.

Веса лежат в [0, 1]. Пропущенные веса подбирает детерминированный локальный поиск, минимизируя квадраты одношаговых ошибок после инициализации. При расчёте интервалов параметры считаются фиксированными. Оцените выбор на более поздних наблюдениях.

## См. также

- [Откуда берётся субботний пик](/foldy/ru/docs/smoothing.md)

[`Forecast.HoltWinters`](/foldy/ru/docs/reference/forecast/Forecast.HoltWinters.md) · [`HoltOptions`](/foldy/ru/docs/reference/forecast/HoltOptions.md) · [`SeasonalOptions`](/foldy/ru/docs/reference/forecast/SeasonalOptions.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/forecast/src/options.ts#L67)
