# `@foldy/stats`

[Guide](https://avytheone.github.io/foldy/docs/stats/) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [На русском](README.ru.md)

Understand the spread of a measurement, estimate uncertainty by resampling clusters and compare several features with principal component analysis.

## How many deliveries took ten days or more?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const deliveries = Frame.fromRows([2, 4, null, 10, 20].map(days => ({ days })))
const counts = deliveries.pipe(
  Frame.summarize($ => ({
    bins: Stats.histogram($.days, { breaks: [10], closed: "left", tails: "keep" }),
  })),
  Frame.collect,
)
console.log(await Effect.runPromise(counts.pipe(Effect.provide(Frame.local))))
```

The two bins contain two deliveries each. The unknown duration contributes to neither. A delivery of exactly ten days goes into the second bin.

- [Resample weeks](https://avytheone.github.io/foldy/docs/examples/stats/weekly-interval/) with `Stats.bootstrapMean` on an array of daily sales.
- [Compare releases](https://avytheone.github.io/foldy/docs/examples/stats/release-profile/) with `Stats.pca` on a snapshot and `Stats.project` on a compatible frame.
- [Cross-check a report](https://avytheone.github.io/foldy/docs/source-parity/) on arrays, CSV, JSONL and Parquet.

## Run from source

Before the first npm release, [set up the workspace](https://avytheone.github.io/foldy/docs/start/) and run this command from its root.

```sh
bun packages/stats/examples/lead-times.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
