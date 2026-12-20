# ContinuousDistribution

`@foldy/stats` · type

Непрерывное распределение с `kind: "continuous"`. Методы `pdf` и `logPdf` возвращают плотность и её логарифм в точке.

```ts
import type { ContinuousDistribution } from "@foldy/stats"
```

## TypeScript

```ts
interface ContinuousDistribution extends ProbabilityDistribution {
    readonly kind: "continuous";
    readonly pdf: Query;
    readonly logPdf: Query;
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

- [`ContinuousDistribution.cdf`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-cdf) — Синхронно возвращает вероятность получить значение не выше порога для уже построенного распределения. [Пример](/foldy/ru/docs/reference/stats/law.cdf.md)
- [`ContinuousDistribution.survival`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-survival) — Возвращает вероятность строго превысить порог. Правый хвост вычисляется напрямую. [Пример](/foldy/ru/docs/reference/stats/law.survival.md)
- [`ContinuousDistribution.quantile`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-quantile) — Находит порог по вероятности левого хвоста. Для целочисленного распределения выбирает наименьшее допустимое значение, на котором накопленная вероятность достигает заданной. [Пример](/foldy/ru/docs/reference/stats/law.quantile.md)
- [`ContinuousDistribution.inverseSurvival`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-inverseSurvival) — Вычисляет порог по вероятности правого хвоста. Малые вероятности можно передавать напрямую без потери точности при вычислении `1 - q`. [Пример](/foldy/ru/docs/reference/stats/law.inverseSurvival.md)
- [`ContinuousDistribution.draw`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-draw) — Запустите Effect из свойства `draw`, чтобы получить одно случайное значение. После имени свойства скобки не нужны. [Пример](/foldy/ru/docs/reference/stats/law.draw.md)
- [`ContinuousDistribution.sample`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-sample) — Создаёт массив случайных наблюдений только для чтения. Размер — обязательное целое от 0 до 4 294 967 295. Ноль даёт пустой массив. [Пример](/foldy/ru/docs/reference/stats/law.sample.md)
- [`ContinuousDistribution.name`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-name) — Название семейства распределений, например `normal`.
- [`ContinuousDistribution.mean`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-mean) — Математическое ожидание. Если у распределения нет конечного среднего, здесь будет `null`.
- [`ContinuousDistribution.variance`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-variance) — Теоретическая дисперсия в квадрате исходных единиц. При отсутствии конечного значения равна `null`.
- [`ContinuousDistribution.kind`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-kind) — Тип распределения. У непрерывного распределения плотность даёт `law.pdf`, у дискретного вероятность отдельного значения даёт `law.pmf`.
- [`ContinuousDistribution.pdf`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-pdf) — Вычисляет плотность непрерывного распределения в точке. Единица измерения результата обратна единице аргумента. [Пример](/foldy/ru/docs/reference/stats/law.pdf.md)
- [`ContinuousDistribution.logPdf`](/foldy/ru/docs/reference/stats/ContinuousDistribution/#member-logPdf) — Вычисляет натуральный логарифм плотности напрямую. Нулевая плотность даёт `-Infinity`. [Пример](/foldy/ru/docs/reference/stats/law.logPdf.md)

[`law.pdf`](/foldy/ru/docs/reference/stats/law.pdf.md) · [`law.logPdf`](/foldy/ru/docs/reference/stats/law.logPdf.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/ru/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/ru/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/ru/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/ru/docs/reference/stats/law.sample.md)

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

## Поведение

Плотность может превышать единицу или обращаться в бесконечность на границе. Для вероятности интервала возьмите разность значений функции распределения на концах. В малом правом хвосте используйте разность вероятностей превышения.

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`Distribution.normal`](/foldy/ru/docs/reference/stats/Distribution.normal.md) · [`law.pdf`](/foldy/ru/docs/reference/stats/law.pdf.md) · [`law.logPdf`](/foldy/ru/docs/reference/stats/law.logPdf.md) · [`ProbabilityDistribution`](/foldy/ru/docs/reference/stats/ProbabilityDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L31)
