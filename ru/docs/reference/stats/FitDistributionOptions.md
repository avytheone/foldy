# FitDistributionOptions

`@foldy/stats` · type

Сначала выберите `family`. Благодаря `NoInfer` тип измерения не расширяет тип семейства. Логические значения допустимы только для `bernoulli`.

```ts
import type { FitDistributionOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface FitDistributionOptions<A extends object, F extends FitFamily> extends SampleOptions {
    readonly family: F;
    readonly value: Selector<A, NoInfer<F> extends "bernoulli" ? number | boolean : number>;
}
```

```ts
missing?: "fail" | "drop"
maxRows?: number
```

- [`FitDistributionOptions.missing`](/foldy/ru/docs/reference/stats/FitDistributionOptions/#member-missing) — По умолчанию до проверки остальных полей исключаются строки с `null` или `undefined` в выбранных столбцах. В режиме `fail` пропуск даёт ошибку. В оставшихся строках `NaN` и бесконечность дают `InvalidObservation`. По умолчанию `"drop"`.
- [`FitDistributionOptions.maxRows`](/foldy/ru/docs/reference/stats/FitDistributionOptions/#member-maxRows) — Неотрицательное безопасное целое. Ограничивает число входных строк до удаления пропусков. Без параметра лимита нет. Превышение даёт `Frame.OutputLimitExceeded`.
- [`FitDistributionOptions.family`](/foldy/ru/docs/reference/stats/FitDistributionOptions/#member-family) — Выбирает семейство распределения и область допустимых наблюдений. Литеральное имя задаёт тип параметров.
- [`FitDistributionOptions.value`](/foldy/ru/docs/reference/stats/FitDistributionOptions/#member-value) — Выберите одно измерение. Только для распределения Бернулли допустим и логический тип.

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

[`Stats.fitDistribution`](/foldy/ru/docs/reference/stats/Stats.fitDistribution.md) · [`FitFamily`](/foldy/ru/docs/reference/stats/FitFamily.md) · [`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`Selector`](/foldy/ru/docs/reference/stats/Selector.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/fitting.ts#L22)
