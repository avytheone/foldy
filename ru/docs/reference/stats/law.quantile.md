# law.quantile

`@foldy/stats` · member

Находит порог по вероятности левого хвоста. Для целочисленного распределения выбирает наименьшее допустимое значение, на котором накопленная вероятность достигает заданной.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/ru/docs/reference/stats/ProbabilityDistribution.md)

```text
law.quantile(0.75)
```

Результат `Effect.Effect<number, StatsError>`

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform({ max: 8 }))
const value = await Effect.runPromise(law.quantile(0.75))
console.log(JSON.stringify(value))
```

Результат

```json
6
```

## Поведение

Используйте конечную вероятность от нуля до единицы включительно. На границах квантиль может быть бесконечным. Неверная вероятность приводит к `StatsError` с причиной `InvalidArgument`. Если внутренний квантиль нельзя представить, возможен `NumericRange`.

## TypeScript

```ts
(p: number): Estimate
```

### Типы из сигнатуры

```ts
type Estimate = Effect.Effect<number, StatsError>;
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

- [Хватит ли восьми копий?](/foldy/ru/docs/examples/stats/stock-risk.md)
- [Оставить время следующему посетителю](/foldy/ru/docs/examples/stats/listening-time.md)

[`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.inverseSurvival`](/foldy/ru/docs/reference/stats/law.inverseSurvival.md) · [`Frame.quantile`](/foldy/ru/docs/reference/frame/Frame.quantile.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L23)
