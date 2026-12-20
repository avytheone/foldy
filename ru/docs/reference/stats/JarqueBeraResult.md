# JarqueBeraResult

`@foldy/stats` · type

Статистика равна `n / 6 * (skewness² + excessKurtosis² / 4)`. Моменты вычислены без поправки, поэтому могут отличаться от значений `Stats.describe`.

```ts
import type { JarqueBeraResult } from "@foldy/stats"
```

## TypeScript

```ts
interface JarqueBeraResult extends TestResult {
    readonly skewness: number;
    readonly excessKurtosis: number;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`JarqueBeraResult.n`](/foldy/ru/docs/reference/stats/JarqueBeraResult/#member-n) — Число строк, вошедших в расчёт.
- [`JarqueBeraResult.dropped`](/foldy/ru/docs/reference/stats/JarqueBeraResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`JarqueBeraResult.skewness`](/foldy/ru/docs/reference/stats/JarqueBeraResult/#member-skewness) — Стандартизованный третий центральный момент без поправки на малую выборку, которую применяет `Stats.describe`.
- [`JarqueBeraResult.excessKurtosis`](/foldy/ru/docs/reference/stats/JarqueBeraResult/#member-excessKurtosis) — Четвёртый стандартизованный момент минус 3, также без поправки на малую выборку.
- [`JarqueBeraResult.statistic`](/foldy/ru/docs/reference/stats/JarqueBeraResult/#member-statistic) — `n / 6 × (skewness² + excessKurtosis² / 4)`. Большие значения указывают на отклонение от формы нормального распределения.
- [`JarqueBeraResult.pValue`](/foldy/ru/docs/reference/stats/JarqueBeraResult/#member-pValue) — Вероятность в правом хвосте предельного распределения χ² с двумя степенями свободы. Для малой выборки приближение может быть неточным.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type JarqueBeraResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.jarqueBera({ value: $ => $.x }),
  Effect.provide(Frame.local),
)
const result: JarqueBeraResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.n, Number(result.skewness.toFixed(2))]))
```

Результат

```json
[4,0]
```

## См. также

- [Какая неделя изменила прогноз?](/foldy/ru/docs/diagnostics.md)

[`Stats.jarqueBera`](/foldy/ru/docs/reference/stats/Stats.jarqueBera.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/groups.ts#L46)
