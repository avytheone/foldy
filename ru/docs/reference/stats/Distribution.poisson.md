# Distribution.poisson

`@foldy/stats` · function

Моделирует число независимых поступлений за интервал при постоянной интенсивности.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.poisson({ rate: 2 })
```

Результат `Effect.Effect<DiscreteDistribution, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.poisson({ rate: 2 }))
console.log(JSON.stringify(Number(law.pmf(0).toFixed(4))))
```

Результат

```json
0.1353
```

## Поведение

Параметр `rate` из [0, 10⁸] задаёт ожидаемое число за выбранный интервал и одновременно дисперсию. Ноль допустим и даёт нулевой исход с вероятностью один. При смене интервала пересчитайте параметр.

Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.

## TypeScript

```ts
(options: { readonly rate: number; }): Effect.Effect<DiscreteDistribution, StatsError, never>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

- [Хватит ли восьми копий?](/foldy/ru/docs/examples/stats/stock-risk.md)

[`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md) · [`law.pmf`](/foldy/ru/docs/reference/stats/law.pmf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L327)
