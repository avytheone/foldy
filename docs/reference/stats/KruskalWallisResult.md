# KruskalWallisResult

`@foldy/stats` · type

The H statistic and its upper-tail probability with `df` equal to the number of observed groups minus one. Follow up with planned comparisons to locate a difference.

```ts
import type { KruskalWallisResult } from "@foldy/stats"
```

## TypeScript

```ts
interface KruskalWallisResult extends TestResult {
    readonly df: number;
}
```

```ts
statistic: number
pValue: number
n: number
dropped: number
```

- [`KruskalWallisResult.n`](/foldy/docs/reference/stats/KruskalWallisResult/#member-n) — Number of rows retained for this calculation.
- [`KruskalWallisResult.dropped`](/foldy/docs/reference/stats/KruskalWallisResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`KruskalWallisResult.pValue`](/foldy/docs/reference/stats/KruskalWallisResult/#member-pValue) — Under the null model, probability of an outcome at least as extreme by this test’s rule. Read it alongside the effect size and assumptions.
- [`KruskalWallisResult.df`](/foldy/docs/reference/stats/KruskalWallisResult/#member-df) — Number of groups minus one for the chi-square approximation.
- [`KruskalWallisResult.statistic`](/foldy/docs/reference/stats/KruskalWallisResult/#member-statistic) — Kruskal–Wallis H computed from pooled ranks and corrected for ties. Interpreting this as a shift in location needs comparable distribution shapes.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats, type KruskalWallisResult } from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const read = data.pipe(
  Stats.kruskalWallis({ value: $ => $.x, group: $ => $.flag }),
  Effect.provide(Frame.local),
)
const result: KruskalWallisResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.df, Number(result.statistic.toFixed(2))]))
```

Expected output

```json
[1,2.4]
```

## See also

- [Comparing playlists](/foldy/docs/groups-and-ranks.md)

[`Stats.kruskalWallis`](/foldy/docs/reference/stats/Stats.kruskalWallis.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L30)
