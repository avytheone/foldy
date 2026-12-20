# Estimate

`@foldy/stats` · type

Величина `estimate` и интервал находятся в шкале отклика, `linearPredictor` и `linkStandardError` — в шкале функции связи. В логистической регрессии с порогом вероятности сравнивайте `estimate`.

```ts
import type { Estimate } from "@foldy/stats"
```

## TypeScript

```ts
interface Estimate {
    readonly estimate: number;
    readonly linearPredictor: number;
    readonly linkStandardError: number;
    readonly interval: "mean" | "prediction";
    readonly confidenceInterval: ConfidenceInterval;
}
```

- [`Estimate.estimate`](/foldy/ru/docs/reference/stats/Estimate/#member-estimate) — Условное среднее после применения обратной функции связи. Оба вида интервалов используют эту точечную оценку.
- [`Estimate.linearPredictor`](/foldy/ru/docs/reference/stats/Estimate/#member-linearPredictor) — Взвешенная сумма до применения обратной функции связи, со свободным членом и логарифмом заданной экспозиции.
- [`Estimate.linkStandardError`](/foldy/ru/docs/reference/stats/Estimate/#member-linkStandardError) — Стандартная ошибка для расчёта границ в шкале функции связи. Для будущего наблюдения включает остаточный разброс.
- [`Estimate.interval`](/foldy/ru/docs/reference/stats/Estimate/#member-interval) — При `mean` интервал относится к условному среднему. При `prediction` он относится к одному будущему наблюдению, для этого нужен классический МНК.
- [`Estimate.confidenceInterval`](/foldy/ru/docs/reference/stats/Estimate/#member-confidenceInterval) — Границы, переведённые в шкалу отклика. У обобщённой линейной модели они могут быть несимметричны относительно точечной оценки.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type EstimateOptions, type Estimate } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const at: EstimateOptions<"size", "gaussian"> = {
  predictors: { size: 5 }, interval: "prediction",
}
const point: Estimate = await Effect.runPromise(Stats.estimate(fit, at))
console.log(JSON.stringify([point.interval, Number(point.estimate.toFixed(2))]))
```

Результат

```json
["prediction",10.5]
```

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

[`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`ConfidenceInterval`](/foldy/ru/docs/reference/stats/ConfidenceInterval.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/prediction.ts#L21)
