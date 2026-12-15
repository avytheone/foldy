# `@foldy/stats`

[Guide](https://avytheone.github.io/foldy/docs/stats/) · [API](https://avytheone.github.io/foldy/docs/stats-api/) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [На русском](README.ru.md)

Analyze a typed Foldy frame with Effect. Select columns using the same expressions as the rest of your query. Fit a distribution, compare groups or train a regression and apply it to a new frame.

## Is a listening booth worth the shelf space?

A shop compares two shifts each week. The booth replaces a shelf that normally sells two records. How many more records does the booth shift sell?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { booth: 2, plain: 3 }, { booth: 10, plain: 7 }, { booth: 9, plain: 5 },
  { booth: 9, plain: 9 }, { booth: 6, plain: 4 }, { booth: 13, plain: 8 },
  { booth: 8, plain: 7 }, { booth: 7, plain: 6 }, { booth: 13, plain: 9 },
  { booth: 7, plain: 4 }, { booth: 8, plain: 10 }, { booth: 9, plain: 5 },
  { booth: 4, plain: null },
])
const report = shifts.pipe(Stats.pairedTTest({
  x: $ => $.booth,
  y: $ => $.plain,
  maxRows: 13,
}))
const result = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(result.n, result.dropped, result.estimate, result.confidenceInterval)
```

The last shift has no match. The other **12 pairs** average **two extra sales**, with a 95% confidence interval from **0.59 to 3.41**. [Move the target](https://avytheone.github.io/foldy/docs/mean-tests/) to see why a gain over zero still leaves the decision open.

- [Estimate demand](https://avytheone.github.io/foldy/docs/distributions/) with `Distribution.poisson` or `Stats.fitDistribution`. Quantiles, probabilities and seeded draws work without a frame executor.
- [Explore relationships](https://avytheone.github.io/foldy/docs/correlation/) with Pearson, Spearman, Kendall and typed matrices.
- [Choose a comparison](https://avytheone.github.io/foldy/docs/groups-and-ranks/) for paired data, independent groups, counts or ranks.
- [Train and score](https://avytheone.github.io/foldy/docs/regression/) with OLS, binomial or Poisson models. Inspect influential observations and test linear constraints.
- [Resample weeks and project principal components](https://avytheone.github.io/foldy/docs/resampling/).

Statistical fits collect the selected data in memory. Filter first and set `maxRows`. For grouped variances, covariances and correlations use `Agg` directly in the frame query. Supply `Frame.local` or the [Parquet executor](https://avytheone.github.io/foldy/docs/polars/) at the boundary.

## Run from source

Before the first npm release, [set up the workspace](https://avytheone.github.io/foldy/docs/start/) and run this command from its root.

```sh
bun packages/stats/examples/paired-sales.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
