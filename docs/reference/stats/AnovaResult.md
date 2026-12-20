# AnovaResult

`@foldy/stats` · type

Read `groups` for means and sizes. The F statistic divides the between-group mean square by the within-group mean square. `etaSquared` is the between-group share of the total sum of squares.

```ts
import type { AnovaResult } from "@foldy/stats"
```

## TypeScript

```ts
interface AnovaResult extends TestResult {
    readonly dfBetween: number;
    readonly dfWithin: number;
    readonly sumSquaresBetween: number;
    readonly sumSquaresWithin: number;
    readonly etaSquared: number;
    readonly groups: ReadonlyArray<{
        readonly label: Category;
        readonly n: number;
        readonly mean: number;
    }>;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`AnovaResult.n`](/foldy/docs/reference/stats/AnovaResult/#member-n) — Number of rows retained for this calculation.
- [`AnovaResult.dropped`](/foldy/docs/reference/stats/AnovaResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`AnovaResult.pValue`](/foldy/docs/reference/stats/AnovaResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`AnovaResult.groups`](/foldy/docs/reference/stats/AnovaResult/#member-groups) — Group label, retained count and sample mean in order of first appearance.
- [`AnovaResult.sumSquaresBetween`](/foldy/docs/reference/stats/AnovaResult/#member-sumSquaresBetween) — Squared distances of group means from the grand mean, weighted by group size and summed.
- [`AnovaResult.sumSquaresWithin`](/foldy/docs/reference/stats/AnovaResult/#member-sumSquaresWithin) — Sum of squared distances from each observation to its own group mean.
- [`AnovaResult.dfBetween`](/foldy/docs/reference/stats/AnovaResult/#member-dfBetween) — Number of groups minus one. Numerator degrees of freedom of the F test.
- [`AnovaResult.dfWithin`](/foldy/docs/reference/stats/AnovaResult/#member-dfWithin) — `n` minus the number of groups. Denominator degrees of freedom.
- [`AnovaResult.statistic`](/foldy/docs/reference/stats/AnovaResult/#member-statistic) — Between-group mean square divided by within-group mean square. This joint test cannot identify which groups differ.
- [`AnovaResult.etaSquared`](/foldy/docs/reference/stats/AnovaResult/#member-etaSquared) — Between-group sum of squares divided by total sum of squares. A descriptive share of variation associated with the grouping.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type AnovaResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.anova({ value: $ => $.x, group: $ => $.flag }),
  Effect.provide(Frame.local),
)
const result: AnovaResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.dfBetween, result.dfWithin]))
```

Expected output

```json
[1,2]
```

## See also

- [Comparing playlists](/foldy/docs/groups-and-ranks.md)

[`Stats.anova`](/foldy/docs/reference/stats/Stats.anova.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md) · [`Category`](/foldy/docs/reference/stats/Category.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/groups.ts#L7)
