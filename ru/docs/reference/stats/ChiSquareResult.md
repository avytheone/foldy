# ChiSquareResult

`@foldy/stats` · type

Для подписей наблюдаемых и ожидаемых частот используйте `rows` и `columns`. Ожидаемая частота равна произведению итогов строки и столбца, делённому на n. Коэффициент V Крамера всегда использует статистику без поправки.

```ts
import type { ChiSquareResult } from "@foldy/stats"
```

## TypeScript

```ts
interface ChiSquareResult extends TestResult {
    readonly df: number;
    readonly rows: readonly Category[];
    readonly columns: readonly Category[];
    readonly observed: ReadonlyArray<ReadonlyArray<number>>;
    readonly expected: ReadonlyArray<ReadonlyArray<number>>;
    readonly minExpected: number;
    readonly cramersV: number;
    readonly corrected: boolean;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`ChiSquareResult.n`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-n) — Число строк, вошедших в расчёт.
- [`ChiSquareResult.dropped`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-dropped) — Число строк, исключённых из-за пропусков в выбранных столбцах. Строки, отсеянные раньше в самом запросе, сюда не входят.
- [`ChiSquareResult.pValue`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-pValue) — Вероятность получить столь же или более экстремальный результат по правилу критерия при верной нулевой модели. Сопоставьте её с величиной эффекта и допущениями.
- [`ChiSquareResult.rows`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-rows) — Метки строк в порядке первого появления среди учтённых наблюдений.
- [`ChiSquareResult.columns`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-columns) — Метки столбцов в порядке первого появления. Они определяют смысл второго индекса в обеих таблицах.
- [`ChiSquareResult.observed`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-observed) — Число наблюдений в ячейках, сначала индекс строки, затем столбца. Сумма всех ячеек равна `n`.
- [`ChiSquareResult.expected`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-expected) — Ожидаемые частоты при независимости. Произведение итогов строки и столбца делится на `n`.
- [`ChiSquareResult.minExpected`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-minExpected) — Минимальная ожидаемая частота. При малых частотах в таблице 2 × 2 рассмотрите `Stats.fisherExact`.
- [`ChiSquareResult.statistic`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-statistic) — Статистика χ² Пирсона. Поправка на непрерывность применяется только при `corrected = true`.
- [`ChiSquareResult.df`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-df) — Число степеней свободы, `(rows.length − 1) × (columns.length − 1)`.
- [`ChiSquareResult.corrected`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-corrected) — Применялась ли поправка Йейтса. Она доступна только для таблицы 2 × 2.
- [`ChiSquareResult.cramersV`](/foldy/ru/docs/reference/stats/ChiSquareResult/#member-cramersV) — Сила связи в шкале от 0 до 1. Рассчитывается по исходной статистике даже при применении поправки в самом тесте.

## Исполняемый пример

[Установите пакеты из примера](/foldy/ru/docs/start.md). Сохраните файл `main.ts` в своём проекте и выполните `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type ChiSquareResult, type ChiSquareOptions } from "@foldy/stats"

const data = Frame.fromRows([
  { a: true, b: true }, { a: true, b: true }, { a: true, b: false },
  { a: false, b: true }, { a: false, b: false }, { a: false, b: false },
])
const settings: ChiSquareOptions = { maxCells: 4 }
const read = data.pipe(
  Stats.chiSquareTest({ row: $ => $.a, column: $ => $.b, ...settings }),
  Effect.provide(Frame.local),
)
const result: ChiSquareResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, result.minExpected]))
```

Результат

```json
[1,1.5]
```

## См. также

- [Приглашения и покупки](/foldy/ru/docs/proportions.md)

[`Stats.chiSquareTest`](/foldy/ru/docs/reference/stats/Stats.chiSquareTest.md) · [`ChiSquareOptions`](/foldy/ru/docs/reference/stats/ChiSquareOptions.md) · [`TestResult`](/foldy/ru/docs/reference/stats/TestResult.md) · [`Category`](/foldy/ru/docs/reference/stats/Category.md)

[Исходник](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L113)
