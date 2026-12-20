# Stats.estimate

`@foldy/stats` · function

Считает отклик и интервал для одного явного вектора признаков. Effect использует готовые параметры модели без фрейма и исполнителя.

```ts
import { Stats } from "@foldy/stats"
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

## Поведение

Передайте ровно имена обученных признаков и их конечные значения. Уровень `confidence` наследуется от модели. По умолчанию `interval: "mean"` оценивает средний отклик. Вариант `"prediction"` учитывает индивидуальный шум и требует классического МНК. Неверные сочетания дают `InvalidArgument`.

Используйте ключи `fit.coefficients`, даже если исходные поля назывались иначе. Для Пуассона экспозиция по умолчанию равна одной единице. Для общего количества задайте положительное значение в единицах обучения.

## TypeScript

```ts
<A extends object, K extends string, F extends Family>(fit: RegressionFit<A, K> & { readonly family: F; }, options: EstimateOptions<NoInfer<K>, NoInfer<F>>): Effect<Estimate, StatsError, never>
```

### Типы из сигнатуры

```ts
type Family = "gaussian" | "binomial" | "poisson";
```

### Другие пути импорта

- `import type { estimate } from "@foldy/stats/adapter"` · `typeof estimate`

## См. также

- [Статистические модели](/foldy/ru/docs/statistical-models.md)

- [Пригласить посетителя послушать пластинку](/foldy/ru/docs/examples/stats/invitations.md)
- [Подготовиться к 30 посетителям](/foldy/ru/docs/examples/stats/forecast.md)
- [Пересмотреть объём заказа](/foldy/ru/docs/examples/stats/count-forecast.md)

[`EstimateOptions`](/foldy/ru/docs/reference/stats/EstimateOptions.md) · [`Estimate`](/foldy/ru/docs/reference/stats/Estimate.md) · [`Stats.predict`](/foldy/ru/docs/reference/stats/Stats.predict.md) · [`RegressionFit`](/foldy/ru/docs/reference/stats/RegressionFit.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/prediction.ts#L29)
