# EstimateOptions

`@foldy/stats` · type

Передайте ровно имена обученных признаков и их конечные значения. Уровень `confidence` наследуется от модели. По умолчанию `interval: "mean"` оценивает средний отклик. Вариант `"prediction"` учитывает индивидуальный шум и требует классического МНК. Неверные сочетания дают `InvalidArgument`.

```ts
import type { EstimateOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface EstimateOptions<K extends string, F extends Family = Family> {
    readonly predictors: Readonly<Record<K, number>>;
    readonly exposure?: "poisson" extends F ? number : never;
    readonly confidence?: number;
    readonly interval?: "mean" | "prediction";
}
```

- [`EstimateOptions.predictors`](/foldy/ru/docs/reference/stats/EstimateOptions/#member-predictors) — Задайте по одному конечному значению на каждый именованный предиктор модели.
- [`EstimateOptions.exposure`](/foldy/ru/docs/reference/stats/EstimateOptions/#member-exposure) — Для модели Пуассона передайте положительную экспозицию в единицах обучения. При отсутствии берётся одна единица.
- [`EstimateOptions.confidence`](/foldy/ru/docs/reference/stats/EstimateOptions/#member-confidence) — По умолчанию берётся уровень доверия из обученной модели. Новое значение должно лежать строго между 0 и 1.
- [`EstimateOptions.interval`](/foldy/ru/docs/reference/stats/EstimateOptions/#member-interval) — Оценивает средний отклик. Для отдельного будущего наблюдения при классическом МНК выберите `prediction`. По умолчанию `"mean"`.

### Типы из сигнатуры

```ts
type Family = "gaussian" | "binomial" | "poisson";
```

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

[`Stats.estimate`](/foldy/ru/docs/reference/stats/Stats.estimate.md) · [`RegressionFit`](/foldy/ru/docs/reference/stats/RegressionFit.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/prediction.ts#L12)
