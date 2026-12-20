# RankMethod

`@foldy/stats` · type

`"auto"` chooses exact enumeration through 40 complete rows for Mann–Whitney and 50 nonzero differences for Wilcoxon. Beyond those limits it uses a tie-adjusted normal approximation. Forcing `"exact"` above the limit gives `InvalidArgument`.

```ts
import type { RankMethod } from "@foldy/stats"
```

## TypeScript

```ts
type RankMethod = "auto" | "exact" | "asymptotic";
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

## Behavior

`continuity` affects the normal approximation only. It defaults to true for Mann–Whitney and false for Wilcoxon. Exact two-sided p-values double the smaller inclusive tail, capped at 1.

## See also

- [Comparing playlists](/foldy/docs/groups-and-ranks.md)

[`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.wilcoxon`](/foldy/docs/reference/stats/Stats.wilcoxon.md) · [`RankTestOptions`](/foldy/docs/reference/stats/RankTestOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/ranks.ts#L7)
