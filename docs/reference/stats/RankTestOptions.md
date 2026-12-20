# RankTestOptions

`@foldy/stats` · type

Set `alternative` to `"two-sided"` (default), `"less"` or `"greater"` before looking at the result. For differences, `greater` refers to `x - y` or the true group minus the false group. Swapping the two variables in a correlation leaves its sign unchanged.

```ts
import type { RankTestOptions } from "@foldy/stats"
```

## TypeScript

```ts
interface RankTestOptions extends TestOptions {
    readonly method?: RankMethod;
    readonly continuity?: boolean;
}
```

```ts
alternative?: Alternative
```

- [`RankTestOptions.method`](/foldy/docs/reference/stats/RankTestOptions/#member-method) — Automatic selection uses exact enumeration through 40 observations for Mann–Whitney or 50 nonzero differences for Wilcoxon. Larger samples use the normal approximation. Default `"auto"`.
- [`RankTestOptions.continuity`](/foldy/docs/reference/stats/RankTestOptions/#member-continuity) — For the normal approximation the default is true for Mann–Whitney and false for Wilcoxon. Exact tests always omit this correction.
- [`RankTestOptions.alternative`](/foldy/docs/reference/stats/RankTestOptions/#member-alternative) — For Mann–Whitney, `greater` favors higher ranks in the true group. For Wilcoxon it favors positive differences `x - y`. Use `less` for the reverse direction. Default `"two-sided"`.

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

## Behavior

`"auto"` chooses exact enumeration through 40 complete rows for Mann–Whitney and 50 nonzero differences for Wilcoxon. Beyond those limits it uses a tie-adjusted normal approximation. Forcing `"exact"` above the limit gives `InvalidArgument`.

`continuity` affects the normal approximation only. It defaults to true for Mann–Whitney and false for Wilcoxon. Exact two-sided p-values double the smaller inclusive tail, capped at 1.

## See also

- [Comparing playlists](/foldy/docs/groups-and-ranks.md)

[`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.wilcoxon`](/foldy/docs/reference/stats/Stats.wilcoxon.md) · [`RankMethod`](/foldy/docs/reference/stats/RankMethod.md) · [`TestOptions`](/foldy/docs/reference/stats/TestOptions.md) · [`Alternative`](/foldy/docs/reference/stats/Alternative.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L8)
