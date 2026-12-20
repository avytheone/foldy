# Distribution.studentT

`@foldy/stats` · function

Строит распределение Стьюдента с центром в нуле и единичным масштабом. Применяется для стандартизованных ошибок при оценённом разбросе.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.studentT({ df: 2 })
```

Результат `Effect.Effect<ContinuousDistribution, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.studentT({ df: 2 }))
console.log(JSON.stringify([law.mean, law.variance]))
```

Результат

```json
[0,null]
```

## Поведение

Укажите `df`. При одной степени свободы или меньше среднее равно `null`. При двух или меньше дисперсия равна `null`, выше — `df / (df - 2)`. Единичный масштаб не гарантирует единичную дисперсию.

Параметры формы и степени свободы должны лежать в [10⁻⁸, 10⁸].

Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.

## TypeScript

```ts
(options: { readonly df: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/ru/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L251)
