# Distribution.negativeBinomial

`@foldy/stats` · function

Считает неудачи до заданного числа успехов. Минимальный исход — ноль.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.negativeBinomial({ successes: 2, probability: 0.5 })
```

Результат `Effect.Effect<DiscreteDistribution, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.negativeBinomial({ successes: 2, probability: 0.5 }))
console.log(JSON.stringify(law.mean))
```

Результат

```json
2
```

## Поведение

Задайте целое `successes` из [1, 10⁸] и `probability` из (0, 1]. При вероятности один неудач нет. Для числа всех попыток прибавьте требуемое число успехов.

Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.

## TypeScript

```ts
(options: { readonly successes: number; readonly probability: number; }): Effect.Effect<DiscreteDistribution, StatsError, never>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md) · [`law.pmf`](/foldy/ru/docs/reference/stats/law.pmf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L353)
