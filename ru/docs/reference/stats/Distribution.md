# Distribution

`@foldy/stats` · namespace

Строит распределение вероятностей по известным параметрам. Как тип `Distribution` — объединение с признаком `kind`.

```ts
import { Distribution } from "@foldy/stats"
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.normal())
console.log(JSON.stringify(law.cdf(0)))
```

Результат

```json
0.5
```

## Поведение

Запустите Effect конструктора, чтобы проверить параметры и получить неизменяемое распределение. Недопустимые параметры дают `StatsError` с причиной `InvalidArgument`. Если существующий момент выходит за конечный диапазон Float64, возможен `NumericRange`. Фрейм и исполнитель не нужны.

Плотность, масса вероятности, функция распределения и вероятность превышения вычисляются синхронно. Квантили и случайные выборки возвращают Effect. Для подбора параметров по данным есть `Stats.fitDistribution`. Для эмпирической функции распределения без выбора семейства используйте `Stats.empirical`.

## TypeScript

```ts
type Distribution = ContinuousDistribution | DiscreteDistribution;
```

```ts
kind: "continuous" | "discrete"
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

- [`Distribution.cdf`](/foldy/ru/docs/reference/stats/Distribution/#member-cdf) — Синхронно возвращает вероятность получить значение не выше порога для уже построенного распределения. [Пример](/foldy/ru/docs/reference/stats/law.cdf.md)
- [`Distribution.survival`](/foldy/ru/docs/reference/stats/Distribution/#member-survival) — Возвращает вероятность строго превысить порог. Правый хвост вычисляется напрямую. [Пример](/foldy/ru/docs/reference/stats/law.survival.md)
- [`Distribution.quantile`](/foldy/ru/docs/reference/stats/Distribution/#member-quantile) — Находит порог по вероятности левого хвоста. Для целочисленного распределения выбирает наименьшее допустимое значение, на котором накопленная вероятность достигает заданной. [Пример](/foldy/ru/docs/reference/stats/law.quantile.md)
- [`Distribution.inverseSurvival`](/foldy/ru/docs/reference/stats/Distribution/#member-inverseSurvival) — Вычисляет порог по вероятности правого хвоста. Малые вероятности можно передавать напрямую без потери точности при вычислении `1 - q`. [Пример](/foldy/ru/docs/reference/stats/law.inverseSurvival.md)
- [`Distribution.draw`](/foldy/ru/docs/reference/stats/Distribution/#member-draw) — Запустите Effect из свойства `draw`, чтобы получить одно случайное значение. После имени свойства скобки не нужны. [Пример](/foldy/ru/docs/reference/stats/law.draw.md)
- [`Distribution.sample`](/foldy/ru/docs/reference/stats/Distribution/#member-sample) — Создаёт массив случайных наблюдений только для чтения. Размер — обязательное целое от 0 до 4 294 967 295. Ноль даёт пустой массив. [Пример](/foldy/ru/docs/reference/stats/law.sample.md)
- [`Distribution.name`](/foldy/ru/docs/reference/stats/Distribution/#member-name) — Название семейства распределений, например `normal`.
- [`Distribution.mean`](/foldy/ru/docs/reference/stats/Distribution/#member-mean) — Математическое ожидание. Если у распределения нет конечного среднего, здесь будет `null`.
- [`Distribution.variance`](/foldy/ru/docs/reference/stats/Distribution/#member-variance) — Теоретическая дисперсия в квадрате исходных единиц. При отсутствии конечного значения равна `null`.
- [`Distribution.kind`](/foldy/ru/docs/reference/stats/Distribution/#member-kind) — Тип распределения. У непрерывного распределения плотность даёт `law.pdf`, у дискретного вероятность отдельного значения даёт `law.pmf`.

[`Distribution.normal`](/foldy/ru/docs/reference/stats/Distribution.normal.md) · [`Distribution.logNormal`](/foldy/ru/docs/reference/stats/Distribution.logNormal.md) · [`Distribution.uniform`](/foldy/ru/docs/reference/stats/Distribution.uniform.md) · [`Distribution.exponential`](/foldy/ru/docs/reference/stats/Distribution.exponential.md) · [`Distribution.gamma`](/foldy/ru/docs/reference/stats/Distribution.gamma.md) · [`Distribution.beta`](/foldy/ru/docs/reference/stats/Distribution.beta.md) · [`Distribution.weibull`](/foldy/ru/docs/reference/stats/Distribution.weibull.md) · [`Distribution.studentT`](/foldy/ru/docs/reference/stats/Distribution.studentT.md) · [`Distribution.chiSquare`](/foldy/ru/docs/reference/stats/Distribution.chiSquare.md) · [`Distribution.f`](/foldy/ru/docs/reference/stats/Distribution.f.md) · [`Distribution.bernoulli`](/foldy/ru/docs/reference/stats/Distribution.bernoulli.md) · [`Distribution.binomial`](/foldy/ru/docs/reference/stats/Distribution.binomial.md) · [`Distribution.poisson`](/foldy/ru/docs/reference/stats/Distribution.poisson.md) · [`Distribution.geometric`](/foldy/ru/docs/reference/stats/Distribution.geometric.md) · [`Distribution.negativeBinomial`](/foldy/ru/docs/reference/stats/Distribution.negativeBinomial.md) · [`law.cdf`](/foldy/ru/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/ru/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/ru/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/ru/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/ru/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/ru/docs/reference/stats/law.sample.md)

### Типы из сигнатуры

```ts
type Query = (value: number) => number;
```

```ts
type Estimate = Effect.Effect<number, StatsError>;
```

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`Distribution.normal`](/foldy/ru/docs/reference/stats/Distribution.normal.md) · [`Distribution.poisson`](/foldy/ru/docs/reference/stats/Distribution.poisson.md) · [`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L43)
