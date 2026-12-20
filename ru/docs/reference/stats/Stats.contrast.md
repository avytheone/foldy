# Stats.contrast

`@foldy/stats` · function

Оценивает одну линейную комбинацию коэффициентов и проверяет её против заданного значения. Например, веса 1 и −1 сравнивают два наклона в совместимых единицах.

```ts
import { Stats } from "@foldy/stats"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ContrastOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { x: 1, y: 3 }, { x: 2, y: 4 },
  { x: 3, y: 6 }, { x: 4, y: 9 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols({ response: $ => $.y, predictors: $ => ({ size: $.x }) }),
  Effect.provide(Frame.local),
))
const change: ContrastOptions<"size"> = { weights: { size: 2 } }
const comparison = await Effect.runPromise(Stats.contrast(fit, change))
console.log(JSON.stringify(Number(comparison.estimate.toFixed(2))))
```

Результат

```json
4
```

## Поведение

В `weights` допустимы только имена обученных признаков. Неуказанные веса, вес `intercept` и `nullValue` по умолчанию нулевые. Нужны конечные числа и хотя бы один ненулевой вес. Для ненулевого веса свободного члена он должен быть в модели.

Этому Effect нужна только обученная модель. Доверительный уровень наследуется от неё, по умолчанию проверка двусторонняя. Ошибочные веса дают `InvalidArgument`. Стандартная ошибка учитывает связь оценок коэффициентов.

## TypeScript

```ts
<A extends object, K extends string>(fit: RegressionFit<A, K>, options: ContrastOptions<NoInfer<K>>): Effect.Effect<Coefficient, StatsError, never>
```

### Другие пути импорта

- `import type { contrast } from "@foldy/stats/adapter"` · `typeof contrast`

## См. также

- [Прогноз продаж](/foldy/ru/docs/regression.md)

- [Проверить два коэффициента вместе](/foldy/ru/docs/examples/stats/traffic.md)

[`ContrastOptions`](/foldy/ru/docs/reference/stats/ContrastOptions.md) · [`Constraint`](/foldy/ru/docs/reference/stats/Constraint.md) · [`Coefficient`](/foldy/ru/docs/reference/stats/Coefficient.md) · [`Stats.wald`](/foldy/ru/docs/reference/stats/Stats.wald.md) · [`RegressionFit`](/foldy/ru/docs/reference/stats/RegressionFit.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/regression.ts#L314)
