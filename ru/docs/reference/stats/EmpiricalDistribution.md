# EmpiricalDistribution

`@foldy/stats` · type

Вызов `cdf(x)` даёт долю значений до x включительно, а `survival(x)` — долю строго больших. Совпадающие наблюдения входят вместе. Для NaN обе функции дают NaN.

```ts
import type { EmpiricalDistribution } from "@foldy/stats"
```

## TypeScript

```ts
interface EmpiricalDistribution extends SampleSize {
    readonly cdf: (x: number) => number;
    readonly survival: (x: number) => number;
    readonly quantile: (p: number) => Effect.Effect<number, StatsError>;
}
```

```ts
n: number
dropped: number
```

- [`EmpiricalDistribution.n`](/foldy/ru/docs/reference/stats/EmpiricalDistribution/#member-n) — Число строк, вошедших в расчёт.
- [`EmpiricalDistribution.dropped`](/foldy/ru/docs/reference/stats/EmpiricalDistribution/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`EmpiricalDistribution.cdf`](/foldy/ru/docs/reference/stats/EmpiricalDistribution/#member-cdf) — Доля значений до `x` включительно. Учитываются все совпадения. На NaN вернётся NaN.
- [`EmpiricalDistribution.survival`](/foldy/ru/docs/reference/stats/EmpiricalDistribution/#member-survival) — Доля значений строго выше `x`. Все наблюдения, равные `x`, исключаются из числителя.
- [`EmpiricalDistribution.quantile`](/foldy/ru/docs/reference/stats/EmpiricalDistribution/#member-quantile) — Возвращает Effect, который выбирает наблюдавшееся значение без интерполяции. Для 0 и 1 вернутся минимум и максимум. Вне [0, 1] возникает `StatsError`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type EmpiricalDistribution } from "@foldy/stats"

const data = Frame.fromRows([{ x: 2 }, { x: 8 }])
const read = data.pipe(
  Stats.empirical({ value: $ => $.x }),
  Effect.provide(Frame.local),
)
const result: EmpiricalDistribution = await Effect.runPromise(read)
console.log(JSON.stringify([result.cdf(2), result.survival(2), await Effect.runPromise(result.quantile(0.5))]))
```

Результат

```json
[0.5,0.5,2]
```

## Поведение

Вызов `quantile(p)` возвращает Effect. При p от 0 до 1 выбирается первое наблюдаемое значение, накопленная частота которого достигла p. На концах получаем минимум и максимум. Недопустимая вероятность даёт `StatsError`.

## См. также

- [Спрос и распределения](/foldy/ru/docs/distributions.md)

[`Stats.empirical`](/foldy/ru/docs/reference/stats/Stats.empirical.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`ProbabilityDistribution`](/foldy/ru/docs/reference/stats/ProbabilityDistribution.md) · [`SampleSize`](/foldy/ru/docs/reference/stats/SampleSize.md) · [`StatsError`](/foldy/ru/docs/reference/stats/StatsError.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/descriptive.ts#L54)
