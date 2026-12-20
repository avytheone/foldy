# IndependentTTestOptions

`@foldy/stats` · type

Вариант `variance: "welch"` по умолчанию допускает разные дисперсии. Вариант `"pooled"` предполагает равные дисперсии и использует n₁ + n₂ − 2 степени свободы. Для обоих нужно хотя бы два наблюдения в каждой группе.

```ts
import type { IndependentTTestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface IndependentTTestOptions extends TTestOptions {
    readonly variance?: "welch" | "pooled";
}
```

```ts
nullValue?: number
confidence?: number
alternative?: Alternative
```

- [`IndependentTTestOptions.variance`](/foldy/ru/docs/reference/stats/IndependentTTestOptions/#member-variance) — Критерий Уэлча допускает разные дисперсии. Объединяйте оценки при обоснованном предположении об общей дисперсии. По умолчанию `"welch"`.
- [`IndependentTTestOptions.nullValue`](/foldy/ru/docs/reference/stats/IndependentTTestOptions/#member-nullValue) — Проверяемое гипотетическое значение в единицах оценки. По умолчанию `0`.
- [`IndependentTTestOptions.confidence`](/foldy/ru/docs/reference/stats/IndependentTTestOptions/#member-confidence) — Уровень доверия строго между 0 и 1. По умолчанию `0.95`.
- [`IndependentTTestOptions.alternative`](/foldy/ru/docs/reference/stats/IndependentTTestOptions/#member-alternative) — Из среднего группы true вычитается среднее группы false. Выберите `greater` для разности больше `nullValue` или `less` для меньшей разности. По умолчанию `"two-sided"`.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type IndependentTTestResult, type IndependentTTestOptions,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const settings: IndependentTTestOptions = { variance: "welch" }
const read = data.pipe(
  Stats.independentTTest({ value: $ => $.x, group: $ => $.flag, ...settings }),
  Effect.provide(Frame.local),
)
const result: IndependentTTestResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.estimate]))
```

Результат

```json
["welch",3]
```

## Поведение

Конечное значение `nullValue` по умолчанию равно нулю. Уровень `confidence` по умолчанию 0,95 и лежит строго между 0 и 1. Нулевая стандартная ошибка даёт `ConstantSample`.

## См. также

- [Достаточен ли прирост?](/foldy/ru/docs/mean-tests.md)

[`Stats.independentTTest`](/foldy/ru/docs/reference/stats/Stats.independentTTest.md) · [`TTestOptions`](/foldy/ru/docs/reference/stats/TTestOptions.md) · [`Alternative`](/foldy/ru/docs/reference/stats/Alternative.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/means.ts#L12)
