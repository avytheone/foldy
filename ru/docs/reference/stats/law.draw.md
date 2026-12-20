# law.draw

`@foldy/stats` · member

Запустите Effect из свойства `draw`, чтобы получить одно случайное значение. После имени свойства скобки не нужны.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/ru/docs/reference/stats/ProbabilityDistribution.md)

```text
law.draw
```

Результат `Effect.Effect<number, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Random } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.poisson({ rate: 2 }))
const value = await Effect.runPromise(law.draw.pipe(Random.withSeed("demo")))
console.log(JSON.stringify(value))
```

Результат

```json
1
```

## Поведение

Effect предоставляет генератор по умолчанию. Оберните Effect в `Random.withSeed` для воспроизводимой последовательности в той же среде. Метод обратной функции использует конечную точность. Редкие события могут ни разу не появиться в небольшой выборке.

## TypeScript

```ts
Estimate
```

### Типы из сигнатуры

```ts
type Estimate = Effect.Effect<number, StatsError>;
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`law.sample`](/foldy/ru/docs/reference/stats/law.sample.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L27)
