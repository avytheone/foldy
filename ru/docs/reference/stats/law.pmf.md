# law.pmf

`@foldy/stats` · member

Возвращает вероятность конкретного дискретного исхода. Для нецелого аргумента масса равна нулю.

```ts
import { Distribution } from "@foldy/stats"
```

`law: DiscreteDistribution` · [`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md)

```text
law.pmf(1)
```

Результат `number`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.bernoulli({ probability: 0.25 }))
const value = law.pmf(1)
console.log(JSON.stringify(value))
```

Результат

```json
0.25
```

## Поведение

Целые числа за пределами носителя тоже дают ноль. При `NaN` получится `NaN`. Чтобы учесть все исходы до указанного включительно, вызовите `law.cdf`.

## TypeScript

```ts
(value: number): number
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md) · [`law.logPmf`](/foldy/ru/docs/reference/stats/law.logPmf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L39)
