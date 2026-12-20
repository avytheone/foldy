# ChiSquareResult

`@foldy/stats` · type

Use `rows` and `columns` to label the observed and expected counts. An expected count equals row total times column total divided by n. Cramér’s V always uses the uncorrected statistic.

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

- [`ChiSquareResult.n`](/foldy/docs/reference/stats/ChiSquareResult/#member-n) — Number of rows retained for this calculation.
- [`ChiSquareResult.dropped`](/foldy/docs/reference/stats/ChiSquareResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`ChiSquareResult.pValue`](/foldy/docs/reference/stats/ChiSquareResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`ChiSquareResult.rows`](/foldy/docs/reference/stats/ChiSquareResult/#member-rows) — Row labels in order of first appearance among retained rows.
- [`ChiSquareResult.columns`](/foldy/docs/reference/stats/ChiSquareResult/#member-columns) — Column labels in first-appearance order. Use these to interpret the second index in each table.
- [`ChiSquareResult.observed`](/foldy/docs/reference/stats/ChiSquareResult/#member-observed) — Actual cell counts, indexed by row then column. The sum of all cells equals `n`.
- [`ChiSquareResult.expected`](/foldy/docs/reference/stats/ChiSquareResult/#member-expected) — Cell counts under independence, computed as row total times column total divided by `n`.
- [`ChiSquareResult.minExpected`](/foldy/docs/reference/stats/ChiSquareResult/#member-minExpected) — Smallest expected count. For a sparse 2 × 2 table, consider `Stats.fisherExact`.
- [`ChiSquareResult.statistic`](/foldy/docs/reference/stats/ChiSquareResult/#member-statistic) — Pearson chi-square statistic, with continuity correction only when `corrected` is true.
- [`ChiSquareResult.df`](/foldy/docs/reference/stats/ChiSquareResult/#member-df) — Degrees of freedom, `(rows.length − 1) × (columns.length − 1)`.
- [`ChiSquareResult.corrected`](/foldy/docs/reference/stats/ChiSquareResult/#member-corrected) — Whether Yates’s correction was applied. Only supported for a 2 × 2 table.
- [`ChiSquareResult.cramersV`](/foldy/docs/reference/stats/ChiSquareResult/#member-cramersV) — Strength of association on a 0 to 1 scale, computed from the uncorrected statistic even when the test uses a correction.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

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

Expected output

```json
[1,1.5]
```

## See also

- [Invitations and purchases](/foldy/docs/proportions.md)

[`Stats.chiSquareTest`](/foldy/docs/reference/stats/Stats.chiSquareTest.md) · [`ChiSquareOptions`](/foldy/docs/reference/stats/ChiSquareOptions.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md) · [`Category`](/foldy/docs/reference/stats/Category.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/counts.ts#L113)
