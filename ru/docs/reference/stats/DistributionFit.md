# DistributionFit

`@foldy/stats` · type

Результат различается по полю `family`. Сузьте тип перед чтением специфичных для семейства `parameters` или вызовом `distribution.pmf` либо `distribution.pdf`.

```ts
import type { DistributionFit } from "@foldy/stats"
```

## TypeScript

```ts
type DistributionFit<F extends FitFamily = FitFamily> = {
    [K in F]: SampleSize & {
        readonly family: K;
        readonly distribution: K extends "poisson" | "bernoulli" ? DiscreteDistribution : ContinuousDistribution;
        readonly parameters: Parameters[K];
        readonly logLikelihood: number;
        readonly aic: number;
        readonly bic: number;
    };
}[F];
```

```ts
n: number
dropped: number
family: F
distribution: F extends "bernoulli" | "poisson" ? DiscreteDistribution : ContinuousDistribution
parameters: Parameters[F]
logLikelihood: number
aic: number
bic: number
```

- [`DistributionFit.n`](/foldy/ru/docs/reference/stats/DistributionFit/#member-n) — Число строк, вошедших в расчёт.
- [`DistributionFit.dropped`](/foldy/ru/docs/reference/stats/DistributionFit/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`DistributionFit.logLikelihood`](/foldy/ru/docs/reference/stats/DistributionFit/#member-logLikelihood) — Суммарное логарифмическое правдоподобие при найденных параметрах. Сравнивайте модели на одних наблюдениях, в одной шкале отклика и с сопоставимыми функциями правдоподобия.
- [`DistributionFit.aic`](/foldy/ru/docs/reference/stats/DistributionFit/#member-aic) — Критерий Акаике, `2k − 2 log L` для k параметров. Среди сопоставимых моделей предпочтительнее меньшее значение.
- [`DistributionFit.bic`](/foldy/ru/docs/reference/stats/DistributionFit/#member-bic) — Байесовский информационный критерий, `k log n − 2 log L`. С ростом выборки штраф за каждый параметр увеличивается.
- [`DistributionFit.family`](/foldy/ru/docs/reference/stats/DistributionFit/#member-family) — Выбранное семейство распределений. Уточните по нему тип параметров.
- [`DistributionFit.parameters`](/foldy/ru/docs/reference/stats/DistributionFit/#member-parameters) — Оценки параметров с именами. При переносе сверьте параметризацию. У гамма-распределения используется `rate`, у распределения Вейбулла — `scale`.
- [`DistributionFit.distribution`](/foldy/ru/docs/reference/stats/DistributionFit/#member-distribution) — Готовое распределение для вероятностей, квантилей и генерации наблюдений. При использовании оценки параметров считаются фиксированными.

### Типы из сигнатуры

```ts
interface Parameters {
    normal: {
        readonly mean: number;
        readonly stdDev: number;
    };
    logNormal: {
        readonly meanLog: number;
        readonly stdDevLog: number;
    };
    exponential: {
        readonly rate: number;
    };
    gamma: {
        readonly shape: number;
        readonly rate: number;
    };
    beta: {
        readonly alpha: number;
        readonly beta: number;
    };
    weibull: {
        readonly shape: number;
        readonly scale: number;
    };
    poisson: {
        readonly rate: number;
    };
    bernoulli: {
        readonly probability: number;
    };
}
```

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type DistributionFit, type FitDistributionOptions, type FitFamily,
} from "@foldy/stats"

const data = Frame.fromRows([{ ok: true }, { ok: false }])
const family = "bernoulli" satisfies FitFamily
const options: FitDistributionOptions<Frame.Row<typeof data>, typeof family> = { family, value: $ => $.ok }
const read = data.pipe(
  Stats.fitDistribution(options),
  Effect.provide(Frame.local),
)
const result: DistributionFit<typeof family> = await Effect.runPromise(read)
console.log(JSON.stringify(result.parameters))
```

Результат

```json
{"probability":0.5}
```

## Поведение

Сравнивайте AIC или BIC на одних наблюдениях, в одной шкале и при сопоставимых правдоподобиях. Меньшее значение предпочтительнее по выбранному критерию. Для проверки предположений о хвостах нужен отдельный анализ.

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`FitFamily`](/foldy/ru/docs/reference/stats/FitFamily.md) · [`ContinuousDistribution`](/foldy/ru/docs/reference/stats/ContinuousDistribution.md) · [`DiscreteDistribution`](/foldy/ru/docs/reference/stats/DiscreteDistribution.md) · [`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/fitting.ts#L26)
