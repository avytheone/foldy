# ProbabilityDistribution

`@foldy/stats` · type

Общий интерфейс распределений. Содержит имя, моменты, оба хвоста, обратные функции и случайные выборки. Когда конечного среднего или дисперсии нет, соответствующее поле равно `null`.

```ts
import type { ProbabilityDistribution } from "@foldy/stats"
```

## TypeScript

```ts
interface ProbabilityDistribution {
    readonly name: string;
    readonly mean: number | null;
    readonly variance: number | null;
    readonly cdf: Query;
    readonly survival: Query;
    readonly quantile: (p: number) => Estimate;
    readonly inverseSurvival: (p: number) => Estimate;
    readonly draw: Estimate;
    readonly sample: (size: number) => Effect.Effect<ReadonlyArray<number>, StatsError>;
}
```

- [`ProbabilityDistribution.cdf`](/foldy/ru/docs/reference/stats/ProbabilityDistribution/#member-cdf) — Синхронно возвращает вероятность получить значение не выше порога для уже построенного распределения. [Пример](/foldy/ru/docs/reference/stats/law.cdf.md)
- [`ProbabilityDistribution.survival`](/foldy/ru/docs/reference/stats/ProbabilityDistribution/#member-survival) — Возвращает вероятность строго превысить порог. Правый хвост вычисляется напрямую. [Пример](/foldy/ru/docs/reference/stats/law.survival.md)
- [`ProbabilityDistribution.quantile`](/foldy/ru/docs/reference/stats/ProbabilityDistribution/#member-quantile) — Находит порог по вероятности левого хвоста. Для целочисленного распределения выбирает наименьшее допустимое значение, на котором накопленная вероятность достигает заданной. [Пример](/foldy/ru/docs/reference/stats/law.quantile.md)
- [`ProbabilityDistribution.inverseSurvival`](/foldy/ru/docs/reference/stats/ProbabilityDistribution/#member-inverseSurvival) — Вычисляет порог по вероятности правого хвоста. Малые вероятности можно передавать напрямую без потери точности при вычислении `1 - q`. [Пример](/foldy/ru/docs/reference/stats/law.inverseSurvival.md)
- [`ProbabilityDistribution.draw`](/foldy/ru/docs/reference/stats/ProbabilityDistribution/#member-draw) — Запустите Effect из свойства `draw`, чтобы получить одно случайное значение. После имени свойства скобки не нужны. [Пример](/foldy/ru/docs/reference/stats/law.draw.md)
- [`ProbabilityDistribution.sample`](/foldy/ru/docs/reference/stats/ProbabilityDistribution/#member-sample) — Создаёт массив случайных наблюдений только для чтения. Размер — обязательное целое от 0 до 4 294 967 295. Ноль даёт пустой массив. [Пример](/foldy/ru/docs/reference/stats/law.sample.md)
- [`ProbabilityDistribution.name`](/foldy/ru/docs/reference/stats/ProbabilityDistribution/#member-name) — Название семейства распределений, например `normal`.
- [`ProbabilityDistribution.mean`](/foldy/ru/docs/reference/stats/ProbabilityDistribution/#member-mean) — Математическое ожидание. Если у распределения нет конечного среднего, здесь будет `null`.
- [`ProbabilityDistribution.variance`](/foldy/ru/docs/reference/stats/ProbabilityDistribution/#member-variance) — Теоретическая дисперсия в квадрате исходных единиц. При отсутствии конечного значения равна `null`.

[`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/ru/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/ru/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/ru/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/ru/docs/reference/stats/law.sample.md)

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

[`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`law.sample`](/foldy/ru/docs/reference/stats/law.sample.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L13)
