# Distribution.weibull

`@foldy/stats` · function

Моделирует срок службы, когда интенсивность отказов может расти или снижаться с возрастом.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.weibull({ shape: 2, scale: 4 })
```

Результат `Effect.Effect<ContinuousDistribution, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.weibull({ shape: 2, scale: 4 }))
console.log(JSON.stringify(Number(law.survival(4).toFixed(4))))
```

Результат

```json
0.3679
```

## Поведение

При `shape` меньше единицы интенсивность отказов снижается, при значении больше единицы растёт. При единице она постоянна. Параметр `scale` должен быть положительным и конечным. В точке масштаба вероятность превышения равна `exp(-1)` при любой форме.

Параметры формы и степени свободы должны лежать в [10⁻⁸, 10⁸].

Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.

## TypeScript

```ts
(options: { readonly shape: number; readonly scale: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/ru/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L288)
