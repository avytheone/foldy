# law.pdf

`@foldy/stats` · member

Вычисляет плотность непрерывного распределения в точке. Единица измерения результата обратна единице аргумента.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ContinuousDistribution` · [`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md)

```text
law.pdf(2)
```

Результат `number`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform({ max: 4 }))
const value = law.pdf(2)
console.log(JSON.stringify(value))
```

Результат

```json
0.25
```

## Поведение

Плотность может превышать единицу или обращаться в бесконечность на границе. Для вероятности интервала возьмите разность значений функции распределения на концах. В малом правом хвосте используйте разность вероятностей превышения.

## TypeScript

```ts
(value: number): number
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`law.logPdf`](/foldy/ru/docs/reference/stats/law.logPdf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L33)
