# law.sample

`@foldy/stats` · member

Создаёт массив случайных наблюдений только для чтения. Размер — обязательное целое от 0 до 4 294 967 295. Ноль даёт пустой массив.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/ru/docs/reference/stats/ProbabilityDistribution.md)

```text
law.sample(4)
```

Результат `Effect.Effect<ReadonlyArray<number>, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect, Random } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.poisson({ rate: 2 }))
const value = await Effect.runPromise(law.sample(4).pipe(Random.withSeed("demo")))
console.log(JSON.stringify(value))
```

Результат

```json
[1,2,0,0]
```

## Поведение

Неверный размер даёт `InvalidArgument`. Память растёт с размером выборки. Допустимая верхняя граница не гарантирует, что массив поместится в память.

Effect предоставляет генератор по умолчанию. Оберните Effect в `Random.withSeed` для воспроизводимой последовательности в той же среде. Метод обратной функции использует конечную точность. Редкие события могут ни разу не появиться в небольшой выборке.

## TypeScript

```ts
(size: number): Effect.Effect<ReadonlyArray<number>, StatsError>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

- [Хватит ли восьми копий?](/foldy/ru/docs/examples/stats/stock-risk.md)

[`law.draw`](/foldy/ru/docs/reference/stats/law.draw.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L28)
