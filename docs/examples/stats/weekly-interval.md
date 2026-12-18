# Can we rely on a promotion?

The mean daily share is 3/14. Resampling whole weeks shows how much depends on one promotion.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/weekly-interval.ts
```

[stats/examples/weekly-interval.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/weekly-interval.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// One row per trading day. The promotion in week 12 ran for three days.
const days = Array.from({ length: 12 }, (_, i) => ({ week: i + 1, bulkShare: i === 11 ? 1 : 0 }))
days.push({ week: 12, bulkShare: 1 }, { week: 12, bulkShare: 1 })

const report = Frame.fromRows(days).pipe(Stats.bootstrapMean({
  value: $ => $.bulkShare,
  clusterBy: $ => $.week,
  maxRows: 14,
  resamples: 5000,
  random: { seed: 64723 },
  interval: { confidence: 0.95 },
}))
const interval = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))

const target = 0.1
const decision = interval.lower > target ? "above-target" : interval.upper <= target ? "within-target" : "inconclusive"
console.log({ ...interval, decision })
```

A bootstrap estimates how much an answer could vary across samples. Draw as many independent units as you started with, allowing repeats. Recalculate the mean and repeat the draw many times. A wide spread of means warns you against relying on a single number.

[Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.bootstrapMean`](/foldy/docs/reference/stats/Stats.bootstrapMean.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
