# FitFamily

`@foldy/stats` · type

Имена семейств для оценки максимальным правдоподобием. Среди конструкторов также есть распределения без встроенной оценки параметров.

```ts
import type { FitFamily } from "@foldy/stats"
```

## TypeScript

```ts
type FitFamily = keyof Parameters;
```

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

Для `normal` допустимы конечные числа. Для `logNormal`, `gamma` и `weibull` нужны положительные значения, для `exponential` допустим и ноль. Семейство `beta` требует значения строго между 0 и 1. Для `poisson` берите неотрицательные безопасные целые числа, для `bernoulli` — 0 и 1 или логические значения. Для Пуассона среднее также не должно превышать 100 000 000, иначе конструктор распределения даст `InvalidArgument`.

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`FitDistributionOptions`](/foldy/ru/docs/reference/stats/FitDistributionOptions.md) · [`Distribution`](/foldy/ru/docs/reference/stats/Distribution.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/fitting.ts#L21)
