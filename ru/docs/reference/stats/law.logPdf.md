# law.logPdf

`@foldy/stats` · member

Вычисляет натуральный логарифм плотности напрямую. Нулевая плотность даёт `-Infinity`.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ContinuousDistribution` · [`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md)

```text
law.logPdf(0.5)
```

Результат `number`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform())
const value = law.logPdf(0.5)
console.log(JSON.stringify(value))
```

Результат

```json
0
```

## Поведение

Плотность может превышать единицу или обращаться в бесконечность на границе. Для вероятности интервала возьмите разность значений функции распределения на концах. В малом правом хвосте используйте разность вероятностей превышения.

## TypeScript

```ts
(value: number): number
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/ru/docs/reference/stats/law.pdf.md) · [`law.logPmf`](/foldy/ru/docs/reference/stats/law.logPmf.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L34)
