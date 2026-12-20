# MannWhitneyResult

`@foldy/stats` · type

The statistic is U for the true group. `superiority` divides U by `nTrue * nFalse`. It estimates the probability of a higher value in a random true–false pair, counting ties at half weight.

```ts
import type { MannWhitneyResult } from "@foldy/stats"
```

## TypeScript

```ts
interface MannWhitneyResult extends RankResult {
    readonly nTrue: number;
    readonly nFalse: number;
    readonly superiority: number;
}
```

```ts
alternative: Alternative
method: "exact" | "asymptotic"
continuity: boolean
statistic: number
pValue: number
n: number
dropped: number
```

- [`MannWhitneyResult.n`](/foldy/docs/reference/stats/MannWhitneyResult/#member-n) — Number of rows retained for this calculation.
- [`MannWhitneyResult.dropped`](/foldy/docs/reference/stats/MannWhitneyResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`MannWhitneyResult.pValue`](/foldy/docs/reference/stats/MannWhitneyResult/#member-pValue) — For an exact two-sided test Foldy doubles the smaller inclusive tail and caps the result at 1. The tails use U for Mann–Whitney and `positive` for Wilcoxon. The asymptotic method uses a normal approximation.
- [`MannWhitneyResult.alternative`](/foldy/docs/reference/stats/MannWhitneyResult/#member-alternative) — Direction chosen for the test. Decide before seeing the sample which tail or tails count as evidence.
- [`MannWhitneyResult.method`](/foldy/docs/reference/stats/MannWhitneyResult/#member-method) — Actual p-value calculation after resolving `auto`. Exact enumeration conditions on observed ranks. The approximation accounts for ties.
- [`MannWhitneyResult.continuity`](/foldy/docs/reference/stats/MannWhitneyResult/#member-continuity) — Whether a half-unit correction was used for the normal approximation. Always false for exact inference.
- [`MannWhitneyResult.nTrue`](/foldy/docs/reference/stats/MannWhitneyResult/#member-nTrue) — Observations retained with `group = true`.
- [`MannWhitneyResult.nFalse`](/foldy/docs/reference/stats/MannWhitneyResult/#member-nFalse) — Observations retained with `group = false`.
- [`MannWhitneyResult.statistic`](/foldy/docs/reference/stats/MannWhitneyResult/#member-statistic) — U for the true group. Count cross-group pairs where its observation is higher and give ties half a point.
- [`MannWhitneyResult.superiority`](/foldy/docs/reference/stats/MannWhitneyResult/#member-superiority) — `U / (nTrue × nFalse)`. A value of 0.5 means neither group wins more pairs.

### Supporting types

```ts
interface RankResult extends TestResult {
    readonly alternative: Alternative;
    readonly method: Exclude<RankMethod, "auto">;
    readonly continuity: boolean;
}
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  Stats, type MannWhitneyResult, type RankTestOptions, type RankMethod,
} from "@foldy/stats"

const data = Frame.fromRows([
  { flag: true, x: 4 }, { flag: true, x: 6 },
  { flag: false, x: 1 }, { flag: false, x: 3 },
])
const method: RankMethod = "auto"
const settings: RankTestOptions = { method }
const read = data.pipe(
  Stats.mannWhitney({ value: $ => $.x, group: $ => $.flag, ...settings }),
  Effect.provide(Frame.local),
)
const result: MannWhitneyResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.superiority]))
```

Expected output

```json
["exact",1]
```

## See also

- [Comparing playlists](/foldy/docs/groups-and-ranks.md)

[`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`RankMethod`](/foldy/docs/reference/stats/RankMethod.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L19)
