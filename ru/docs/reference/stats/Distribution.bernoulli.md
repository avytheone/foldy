# Distribution.bernoulli

`@foldy/stats` · function

Описывает одно испытание с числовыми исходами 0 и 1.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.bernoulli({ probability: 0.25 })
```

Результат `Effect.Effect<DiscreteDistribution, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.bernoulli({ probability: 0.25 }))
console.log(JSON.stringify(law.pmf(1)))
```

Результат

```json
0.25
```

## Поведение

Параметр `probability` на отрезке [0, 1] — вероятность единицы. На границах исход постоянен. Для нескольких независимых испытаний есть `Distribution.binomial`.

Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.

## TypeScript

```ts
(options: { readonly probability: number; }): Effect.Effect<DiscreteDistribution, StatsError, never>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md) · [`law.pmf`](/foldy/ru/docs/reference/stats/law.pmf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L323)
