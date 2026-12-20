# Distribution.f

`@foldy/stats` · function

Строит F-распределение отношения нормированных оценок разброса, применяемое в дисперсионном анализе.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.f({ df1: 2, df2: 6 })
```

Результат `Effect.Effect<ContinuousDistribution, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.f({ df1: 2, df2: 6 }))
console.log(JSON.stringify(law.mean))
```

Результат

```json
1.5
```

## Поведение

Параметр `df1` относится к числителю, `df2` — к знаменателю. При `df2 ≤ 2` среднее равно `null`, при `df2 ≤ 4` дисперсия равна `null`. Перестановка степеней свободы меняет вероятность в хвосте.

Параметры формы и степени свободы должны лежать в [10⁻⁸, 10⁸].

Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.

## TypeScript

```ts
(options: { readonly df1: number; readonly df2: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/ru/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L265)
