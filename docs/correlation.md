# Plays and sales

**Correlation** tells you how two measurements tend to move together. Record both on the same objects, then look at the pairs. A strong relationship can flag a useful clue. A third factor could still explain both changes.

**Correlation and a shared cause**. Three deployments logged 100, 200 and 300 requests, with 1, 2 and 3 errors respectively.

- Error count → 1 → 2 → 3. Traffic and error counts move in perfect step. Is the service becoming less reliable?
- Error rate → 1% → 1% → 1%. The failure rate is unchanged. Higher traffic alone can explain the higher counts.

On ordinary shifts, more plays tend to go with more sales. Then comes a launch with 24 plays and just four sales. What changed?

## Add the thirteenth night

A dot represents one shift with the booth. Include the launch and watch all three coefficients.

[Open the interactive example](/foldy/docs/correlation/#demo-correlation)

The launch sold out. Four records were available, so observed sales put a lower bound on demand. Removing this observation just because it weakens a correlation would hide a real operating condition. Show the two analyses and label the populations they describe.

## Choose a relationship

Do the points follow a straight line, or do larger inputs usually lead to larger outputs in some other pattern? **Pearson** measures a straight-line relationship. **Spearman** compares positions in sorted lists. **Kendall** checks how often pairs appear in the same order.

**Pearson, Spearman and Kendall**. A loop over inputs of size 1, 2, 3 and 4 took 1, 2, 4 and 100 ms.

- Straight line → Pearson ≈ 0.79. The final jump is much larger than the first two. A straight line misses that bend.
- Order → Spearman and Kendall = 1. Larger inputs took longer in every pair. The order is perfect even with the huge final jump.

| Method | What does it measure? | Regular shifts | Including launch |
| --- | --- | ---: | ---: |
| `pearson` | Linear association, in units of standard deviation | 0.869 | 0.163 |
| `spearman` | Linear association of ranks, averaging ties | 0.856 | 0.520 |
| `kendall` | Balance of concordant and discordant pairs, adjusted for ties | 0.742 | 0.487 |

Pearson reacts strongly to a point far from both means. Spearman and Kendall care about order. They still change when the busiest shift ranks near the bottom in sales. None of these coefficients separates the influence of visitors, available stock and listening itself.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const plays = [3, 9, 7, 11, 5, 13, 7, 6, 14, 4, 10, 6]
const sales = [2, 10, 9, 9, 6, 13, 8, 7, 13, 7, 8, 9]
const shifts = Frame.fromRows(plays.map((plays, i) => ({ plays, sales: sales[i]! })))
const report = shifts.pipe(Stats.correlation({
  x: $ => $.plays, y: $ => $.sales, method: "spearman",
}))
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

`Stats.correlation` needs three complete pairs and variation on both axes. The null hypothesis sets the chosen correlation coefficient to zero. A zero coefficient can hide nonlinear dependence. Pearson uses a t reference under independent bivariate normal sampling and reports an approximate Fisher z interval when `n > 3`. Spearman uses an approximate t reference. Kendall uses tau-b and a tie-adjusted normal approximation. For a dozen shifts treat the rank p-values with care. [SciPy discusses small samples for Spearman](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.spearmanr.html).

## Keep one sample for the matrix

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const shifts = Frame.fromRows([
  { visits: 18, plays: 3, sold: 2 },
  { visits: 32, plays: 9, sold: 10 },
  { visits: 28, plays: 7, sold: 9 },
  { visits: null, plays: 11, sold: 9 },
])
const report = Stats.correlationMatrix(shifts, {
  columns: $ => ({ visitors: $.visits, plays: $.plays, sales: $.sold }),
})
const { n, dropped, values } = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
console.log(n, dropped, values.plays.sales) // Three rows in every cell
```

A matrix drops a row if **any** selected feature is missing. This makes its cells comparable. A series of separate pairwise analyses could use different shifts. Keys follow your selector, so TypeScript checks `values.plays.sales`.

`Stats.covarianceMatrix` preserves the original units and divides by `n - ddof`. Constant columns produce zero covariance and undefined correlation, represented by `null` in a correlation matrix. Use `Frame.covariance` or `Frame.correlation` inside [Frame.summarize](/foldy/docs/aggregation.md) for a separate result per group. Each aggregate there sees its own complete pairs.

[Run the full comparison](/foldy/docs/examples/stats/audience.md) or [model sales for a shift you haven't observed yet](/foldy/docs/regression.md).

Choose the columns before calling a matrix method. A matrix with `k` columns returns `k²` entries. Pearson and Spearman calculate each pair once, reusing column sums and ranks across the matrix. Foldy processes the cross-products in batches and yields to Effect between them. The selected rows still need to fit in memory.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.correlation`](/foldy/docs/reference/stats/Stats.correlation.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Stats.correlationMatrix`](/foldy/docs/reference/stats/Stats.correlationMatrix.md)
