# WilcoxonResult

`@foldy/stats` · type

`positive` and `negative` are rank sums. A two-sided test reports their minimum as `statistic`. A one-sided test reports the positive sum. Check `n - zeros` for the number ranked.

```ts
import type { WilcoxonResult } from "@foldy/stats"
```

## TypeScript

```ts
interface WilcoxonResult extends RankResult {
    readonly zeros: number;
    readonly positive: number;
    readonly negative: number;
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

- [`WilcoxonResult.n`](/foldy/docs/reference/stats/WilcoxonResult/#member-n) — Number of rows retained for this calculation.
- [`WilcoxonResult.dropped`](/foldy/docs/reference/stats/WilcoxonResult/#member-dropped) — Rows skipped for missing values in the selected columns. Rows removed by earlier query steps never enter this count.
- [`WilcoxonResult.pValue`](/foldy/docs/reference/stats/WilcoxonResult/#member-pValue) — For an exact two-sided test Foldy doubles the smaller inclusive tail and caps the result at 1. The tails use U for Mann–Whitney and `positive` for Wilcoxon. The asymptotic method uses a normal approximation.
- [`WilcoxonResult.alternative`](/foldy/docs/reference/stats/WilcoxonResult/#member-alternative) — Direction chosen for the test. Decide before seeing the sample which tail or tails count as evidence.
- [`WilcoxonResult.method`](/foldy/docs/reference/stats/WilcoxonResult/#member-method) — Actual p-value calculation after resolving `auto`. Exact enumeration conditions on observed ranks. The approximation accounts for ties.
- [`WilcoxonResult.continuity`](/foldy/docs/reference/stats/WilcoxonResult/#member-continuity) — Whether a half-unit correction was used for the normal approximation. Always false for exact inference.
- [`WilcoxonResult.zeros`](/foldy/docs/reference/stats/WilcoxonResult/#member-zeros) — Complete pairs with exactly zero difference. The rank calculation uses `n − zeros` pairs.
- [`WilcoxonResult.positive`](/foldy/docs/reference/stats/WilcoxonResult/#member-positive) — Sum of absolute-difference ranks with `x − y > 0`.
- [`WilcoxonResult.negative`](/foldy/docs/reference/stats/WilcoxonResult/#member-negative) — Sum of ranks with `x − y < 0`. The sum itself is nonnegative.
- [`WilcoxonResult.statistic`](/foldy/docs/reference/stats/WilcoxonResult/#member-statistic) — Smaller rank sum for the two-sided test. Either one-sided test reports `positive`.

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
import { Stats, type WilcoxonResult } from "@foldy/stats"

const data = Frame.fromRows([{ x: 4, y: 1 }, { x: 5, y: 4 }, { x: 2, y: 2 }])
const read = data.pipe(
  Stats.wilcoxon({ x: $ => $.x, y: $ => $.y }),
  Effect.provide(Frame.local),
)
const result: WilcoxonResult = await Effect.runPromise(read)
console.log(JSON.stringify([result.method, result.zeros, result.statistic]))
```

Expected output

```json
["exact",1,0]
```

## See also

- [Comparing playlists](/foldy/docs/groups-and-ranks.md)

[`Stats.wilcoxon`](/foldy/docs/reference/stats/Stats.wilcoxon.md) · [`RankMethod`](/foldy/docs/reference/stats/RankMethod.md) · [`TestResult`](/foldy/docs/reference/stats/TestResult.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L25)
