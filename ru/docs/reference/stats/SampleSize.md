# SampleSize

`@foldy/stats` · type

Поле `n` считает полные наблюдения в расчёте. В `dropped` входят строки, исключённые из-за пропусков выбранных полей. Строки, отфильтрованные до анализа, в эти счётчики не попадают.

```ts
import type { SampleSize } from "@foldy/stats"
```

## TypeScript

```ts
interface SampleSize {
    readonly n: number;
    readonly dropped: number;
}
```

- [`SampleSize.n`](/foldy/ru/docs/reference/stats/SampleSize/#member-n) — Число строк, вошедших в расчёт.
- [`SampleSize.dropped`](/foldy/ru/docs/reference/stats/SampleSize/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type Analysis, type Description, type Selector, type SampleOptions, type SampleSize,
} from "@foldy/stats"

type Row = { x: number | null }
const value: Selector<Row, number> = $ => $.x
const options: SampleOptions = { missing: "drop", maxRows: 2 }
const data = Frame.fromRows<Row>([{ x: 1 }, { x: null }])
const read: Analysis<Description, never, never> =
  Stats.describe(data, { value, ...options })
const { n, dropped }: SampleSize = await Effect.runPromise(read.pipe(
  Effect.provide(Frame.local),
))
console.log(JSON.stringify({ n, dropped }))
```

Результат

```json
{"n":1,"dropped":1}
```

## См. также

- [Справочник по статистике](/foldy/ru/docs/stats-api.md)

[`SampleOptions`](/foldy/ru/docs/reference/stats/SampleOptions.md) · [`Stats.describe`](/foldy/ru/docs/reference/stats/Stats.describe.md) · [`Stats.correlation`](/foldy/ru/docs/reference/stats/Stats.correlation.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/sample.ts#L14)
