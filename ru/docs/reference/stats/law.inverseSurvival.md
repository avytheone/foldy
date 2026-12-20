# law.inverseSurvival

`@foldy/stats` · member

Вычисляет порог по вероятности правого хвоста. Малые вероятности можно передавать напрямую без потери точности при вычислении `1 - q`.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/ru/docs/reference/stats/ProbabilityDistribution.md)

```text
law.inverseSurvival(0.25)
```

Результат `Effect.Effect<number, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform({ max: 8 }))
const value = await Effect.runPromise(law.inverseSurvival(0.25))
console.log(JSON.stringify(value))
```

Результат

```json
6
```

## Поведение

Используйте конечную вероятность от нуля до единицы включительно. На границах квантиль может быть бесконечным. Неверная вероятность приводит к `StatsError` с причиной `InvalidArgument`. Если внутренний квантиль нельзя представить, возможен `NumericRange`.

## TypeScript

```ts
(p: number): Estimate
```

### Типы из сигнатуры

```ts
type Estimate = Effect.Effect<number, StatsError>;
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`law.survival`](/foldy/ru/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L25)
