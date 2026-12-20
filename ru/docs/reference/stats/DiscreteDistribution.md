# DiscreteDistribution

`@foldy/stats` · type

Целочисленное распределение с `kind: "discrete"`. Метод `pmf(k)` даёт вероятность ровно `k`. Накопленная вероятность меняется скачком в целых точках носителя.

```ts
import type { DiscreteDistribution } from "@foldy/stats"
```

## TypeScript

```ts
interface DiscreteDistribution extends ProbabilityDistribution {
    readonly kind: "discrete";
    readonly pmf: Query;
    readonly logPmf: Query;
}
```

```ts
name: string
mean: number | null
variance: number | null
cdf: Query
survival: Query
quantile: (p: number) => Estimate
inverseSurvival: (p: number) => Estimate
draw: Estimate
sample: (size: number) => Effect.Effect<ReadonlyArray<number>, StatsError>
```

- [`DiscreteDistribution.cdf`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-cdf) — Синхронно возвращает вероятность получить значение не выше порога для уже построенного распределения. [Пример](/foldy/ru/docs/reference/stats/law.cdf.md)
- [`DiscreteDistribution.survival`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-survival) — Возвращает вероятность строго превысить порог. Правый хвост вычисляется напрямую. [Пример](/foldy/ru/docs/reference/stats/law.survival.md)
- [`DiscreteDistribution.quantile`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-quantile) — Находит порог по вероятности левого хвоста. Для целочисленного распределения выбирает наименьшее допустимое значение, на котором накопленная вероятность достигает заданной. [Пример](/foldy/ru/docs/reference/stats/law.quantile.md)
- [`DiscreteDistribution.inverseSurvival`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-inverseSurvival) — Вычисляет порог по вероятности правого хвоста. Малые вероятности можно передавать напрямую без потери точности при вычислении `1 - q`. [Пример](/foldy/ru/docs/reference/stats/law.inverseSurvival.md)
- [`DiscreteDistribution.draw`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-draw) — Запустите Effect из свойства `draw`, чтобы получить одно случайное значение. После имени свойства скобки не нужны. [Пример](/foldy/ru/docs/reference/stats/law.draw.md)
- [`DiscreteDistribution.sample`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-sample) — Создаёт массив случайных наблюдений только для чтения. Размер — обязательное целое от 0 до 4 294 967 295. Ноль даёт пустой массив. [Пример](/foldy/ru/docs/reference/stats/law.sample.md)
- [`DiscreteDistribution.name`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-name) — Название семейства распределений, например `normal`.
- [`DiscreteDistribution.mean`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-mean) — Математическое ожидание. Если у распределения нет конечного среднего, здесь будет `null`.
- [`DiscreteDistribution.variance`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-variance) — Теоретическая дисперсия в квадрате исходных единиц. При отсутствии конечного значения равна `null`.
- [`DiscreteDistribution.kind`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-kind) — Тип распределения. У непрерывного распределения плотность даёт `law.pdf`, у дискретного вероятность отдельного значения даёт `law.pmf`.
- [`DiscreteDistribution.pmf`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-pmf) — Возвращает вероятность конкретного дискретного исхода. Для нецелого аргумента масса равна нулю. [Пример](/foldy/ru/docs/reference/stats/law.pmf.md)
- [`DiscreteDistribution.logPmf`](/foldy/ru/docs/reference/stats/DiscreteDistribution/#member-logPmf) — Вычисляет натуральный логарифм вероятности дискретного исхода. Невозможные исходы дают `-Infinity`. [Пример](/foldy/ru/docs/reference/stats/law.logPmf.md)

[`law.pmf`](/foldy/ru/docs/reference/stats/law.pmf.md) · [`law.logPmf`](/foldy/ru/docs/reference/stats/law.logPmf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/ru/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/ru/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/ru/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/ru/docs/reference/stats/law.sample.md)

### Типы из сигнатуры

```ts
type Query = (value: number) => number;
```

```ts
type Estimate = Effect.Effect<number, StatsError>;
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import {
  Distribution, type ProbabilityDistribution,
  type ContinuousDistribution, type DiscreteDistribution,
} from "@foldy/stats"

const greaterThanZero = (law: ProbabilityDistribution) => law.survival(0)
const normal: ContinuousDistribution =
  await Effect.runPromise(Distribution.normal())
const coin: DiscreteDistribution =
  await Effect.runPromise(Distribution.bernoulli({ probability: 0.25 }))
console.log(JSON.stringify({
  tails: [normal, coin].map(greaterThanZero),
  density: Number(normal.pdf(0).toFixed(3)), mass: coin.pmf(0),
}))
```

Результат

```json
{"tails":[0.5,0.25],"density":0.399,"mass":0.75}
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`Distribution.binomial`](/foldy/ru/docs/reference/stats/Distribution.binomial.md) · [`law.pmf`](/foldy/ru/docs/reference/stats/law.pmf.md) · [`law.logPmf`](/foldy/ru/docs/reference/stats/law.logPmf.md) · [`ProbabilityDistribution`](/foldy/ru/docs/reference/stats/ProbabilityDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L37)
