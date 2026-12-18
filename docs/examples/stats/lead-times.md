# Count slow shipments

The median is seven days. Two out of four measured shipments took at least ten days.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/lead-times.ts
```

[stats/examples/lead-times.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/lead-times.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const deliveries = Frame.fromRows([
  { days: 2 }, { days: 4 }, { days: null }, { days: 10 }, { days: 20 },
])

const report = deliveries.pipe(
  Frame.summarize($ => ({
    measured: Frame.countWhere($.days.isNotNull()),
    median: Frame.quantile($.days, 0.5, { method: "linear" }),
    p90: Frame.quantile($.days, 0.9, { method: "linear" }),
    bins: Stats.histogram($.days, { breaks: [3, 7, 10], closed: "left", tails: "keep" }),
  })),
  Frame.collect,
)

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))))
```

A histogram shows where observations pile up. Start with individual measurements, split the scale into ranges and count how many fall into each. It can reveal a group of slow requests hidden behind an ordinary average.

[Histograms, bootstrap and PCA](/foldy/docs/resampling.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`Stats.histogram`](/foldy/docs/reference/stats/Stats.histogram.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
