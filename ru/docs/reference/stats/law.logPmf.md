# law.logPmf

`@foldy/stats` · member

Вычисляет натуральный логарифм вероятности дискретного исхода. Невозможные исходы дают `-Infinity`.

```ts
import { Distribution } from "@foldy/stats"
```

`law: DiscreteDistribution` · [`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md)

```text
law.logPmf(0)
```

Результат `number`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.poisson({ rate: 3 }))
const value = law.logPmf(0)
console.log(JSON.stringify(value))
```

Результат

```json
-3
```

## Поведение

При суммировании логарифмов правдоподобия используйте этот метод напрямую. Если сначала округлить малую вероятность до нуля, конечный логарифм потеряется.

## TypeScript

```ts
(value: number): number
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md) · [`law.pmf`](/foldy/ru/docs/reference/stats/law.pmf.md) · [`law.logPdf`](/foldy/ru/docs/reference/stats/law.logPdf.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L40)
