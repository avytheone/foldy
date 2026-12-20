# Distribution.logNormal

`@foldy/stats` · function

Моделирует положительную величину с нормально распределённым натуральным логарифмом.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.logNormal()
```

Результат `Effect.Effect<ContinuousDistribution, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.logNormal())
console.log(JSON.stringify(law.cdf(1)))
```

Результат

```json
0.5
```

## Поведение

Задайте конечное `meanLog` (по умолчанию 0) и положительное конечное `stdDevLog` (по умолчанию 1) в логарифмической шкале. Медиана в исходных единицах равна `exp(meanLog)`. Среднее выше, что важно для длительностей с длинным правым хвостом.

Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.

## TypeScript

```ts
(options?: { readonly meanLog?: number; readonly stdDevLog?: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/ru/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L168)
