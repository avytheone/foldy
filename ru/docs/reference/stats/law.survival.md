# law.survival

`@foldy/stats` · member

Возвращает вероятность строго превысить порог. Правый хвост вычисляется напрямую.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/ru/docs/reference/stats/ProbabilityDistribution.md)

```text
law.survival(0)
```

Результат `number`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.bernoulli({ probability: 0.5 }))
const value = law.survival(0)
console.log(JSON.stringify(value))
```

Результат

```json
0.5
```

## Поведение

Для целочисленной величины вероятность получить как минимум пять равна `law.survival(4)`. Порог пять исключит саму пятёрку.

## TypeScript

```ts
(value: number): number
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

- [Хватит ли восьми копий?](/foldy/ru/docs/examples/stats/stock-risk.md)
- [Оставить время следующему посетителю](/foldy/ru/docs/examples/stats/listening-time.md)

[`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.inverseSurvival`](/foldy/ru/docs/reference/stats/law.inverseSurvival.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L21)
