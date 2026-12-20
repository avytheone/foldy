# Distribution.uniform

`@foldy/stats` · function

Даёт равные вероятности отрезкам одинаковой длины внутри конечного диапазона.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.uniform({ min: 2, max: 6 })
```

Результат `Effect.Effect<ContinuousDistribution, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform({ min: 2, max: 6 }))
console.log(JSON.stringify(law.pdf(4)))
```

Результат

```json
0.25
```

## Поведение

По умолчанию `min` равен 0, `max` равен 1. Ширина должна быть конечной и положительной. Плотность внутри диапазона равна обратной ширине, снаружи — нулю.

Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.

## TypeScript

```ts
(options?: { readonly min?: number; readonly max?: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/ru/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L187)
