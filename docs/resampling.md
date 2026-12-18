# Histograms, bootstrap and PCA

A **histogram** shows where observations pile up. Start with individual measurements, split the scale into ranges and count how many fall into each. It can reveal a group of slow requests hidden behind an ordinary average.

**Histogram**. Two services each handled eight requests in 100 ms on average. Would a 300 ms timeout work for both?

- Service A → 0 late requests. Four requests took 90 ms and four took 110 ms. Each bar counts requests in a time range.
- Service B → 1 late request in 8. Seven took 50 ms and one took 450 ms. The bar on the right reveals the slow request that the mean hid.

Choose the boundaries to suit the question. To check a timeout, put a boundary there. To compare two services, keep the same boundaries. Very wide bins can hide a spike. Very narrow bins may give you mostly empty bars. [How to read histogram shapes (NIST)](https://www.itl.nist.gov/div898/handbook/eda/section3/eda33e.htm).

## Count deliveries in a range

Side B knows how long four deliveries took. In [lead-times.ts](/foldy/docs/examples/stats/lead-times.md) the times are `[2, 4, null, 10, 20]` days. The median is seven days. No order actually arrived in seven days. How many took ten or more?

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const deliveries = Frame.fromRows([2, 4, null, 10, 20].map(days => ({ days })))
const report = deliveries.pipe(
  Frame.summarize($ => ({
    bins: Stats.histogram($.days, {
      breaks: [3, 7, 10], closed: "left", tails: "keep",
    }),
  })),
  Frame.collect,
)
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

| Days | Count |
| --- | ---: |
| Below 3 | 1 |
| [3, 7) | 1 |
| [7, 10) | 0 |
| 10 and above | 2 |

The left boundary belongs to its bin. A shipment of exactly ten days goes into the last bin. Nulls contribute nothing. A group with no measurements has all zero counts. Breaks must be nonempty, finite and strictly increasing. Bad breaks fail with `InvalidPlan`. Nonfinite observations fail with `DataViolation`. Use `Frame.local` for this aggregate.

`Stats.histogram` skips explicit `null` values and rejects `undefined`. For an optional column, use `$.days.fillNull(null)` to make missing values explicit before binning.

## Keep related days together

A **bootstrap** estimates how much an answer could vary across samples. Draw as many independent units as you started with, allowing repeats. Recalculate the mean and repeat the draw many times. A wide spread of means warns you against relying on a single number.

**Bootstrap resampling**. The same job ran on four independent machines. How much does our estimate depend on which machines we got?

- Original → Mean 80 ms. A, B and C are fast. D alone pulls the mean up. Imagine drawing four machine names from a hat, replacing each after a draw.
- One resample → Mean 55 ms. We drew B and C twice each. D could also have appeared twice. Save the mean and start over.
- All draws → 45–140 ms. Here we can list all 256 ordered draws. The middle roughly 95% of their means span a wide range. More machines would tell us more than more draws.

**What should we draw together?** Choose units that can reasonably be treated as independent. Even with a hundred timings on each machine, you still have four machines. To study differences between machines, keep all timings from a machine together. Such a group is called a **cluster**. At the shop, days of one promotion have a similar connection.

In [weekly-interval.ts](/foldy/docs/examples/stats/weekly-interval.md), eleven weeks contributed one day each with zero bulk orders. The promotion week contributed three days where every order was large. The mean daily share is **3/14**, about 21%. Giving each week equal weight would answer a different question.

`Stats.bootstrapMean` selects the daily value with `value` and the week with `clusterBy`. Each resample draws whole weeks with replacement, keeping every day of each drawn week. A week drawn twice supplies its days twice. Each included day gets the same weight.

On a frame, pass field optics or expression selectors and a row limit. The result includes `n`, `dropped` and `clusters`. On an array, pass field optics or row functions. The array form returns just `mean`, `lower` and `upper` without needing an executor. [Compare the array form across four sources](/foldy/docs/source-parity.md).

How do you read a **95% percentile interval**? Sort the resampled means and leave about 2.5% outside each end. After 5,000 resamples the interval here runs from **0 to 50%**. The target of 10% is inside. One promotion is weak evidence for predicting the next.

More draws cannot supply more independent weeks or bring missing days back. Keep the row order and `seed` fixed to reproduce the interval, because clusters are numbered by first appearance. [Resampling with replacement (NIST)](https://www.itl.nist.gov/div898/handbook/eda/section3/eda334.htm).

## Compare several features

**Principal component analysis (PCA)** gives you a few directions along which objects differ the most. Start with several numeric measurements per object. A score places one object along a direction. Look at which measurements move together before giving the direction a name.

**Principal component analysis (PCA)**. On three machines, CPU and memory use are 20/30, 50/60 and 80/90 percent. What can one coordinate keep?

- These machines → One direction. As CPU usage rises, memory follows exactly. Position along this line captures all differences between the three machines.
- Add 80/10 → Two directions. Now heavy CPU use can come with low memory use. Keeping only the main direction loses some information.

[release-profile.ts](/foldy/docs/examples/stats/release-profile.md) fits a principal component to in-store listens and web orders. A high score puts Relay near the listening end. Mono sits near the online end. The sample illustrates the calculation and cannot establish why people bought a record.

1. [Declare](/foldy/docs/models.md) `Profile` with `Stats.Pca`, finite numeric features, a unique `rowOrder` and names for the axes. Put `title` in `trainOnly` so only `Profile.fit(releases)` needs the order key. Defaults use z-scores with `ddof: 1` and reject constant columns. Set `maxRows` to limit training. For a changing local source, use `Frame.withMaterialized` to fit and score the same rows.
2. **Loadings** tell you how each feature contributes to an axis. With matching signs, increasing either feature moves a point the same way. Opposite signs can reveal contrasting profiles. The first significant loading is positive by convention. Repeated eigenvalues do not determine individual axes uniquely.
3. `fit.project(input)` adds scores without refitting. Use `Stats.project(fit, input, { axes: ["PC1"] })` for selected axes. Supply `columns` to map a different input layout onto **all original feature names** in the same units. The model captures feature expressions and can outlive the snapshot. Collect projections of that snapshot before it expires.

Training and projection evaluate features as Float64. Unknown axes, feature-name mismatches and declared column collisions give `InvalidPlan`. A collision visible only when reading a row gives `DataViolation`. The library preserves thrown feature or bootstrap selector errors in `StatsError.cause`. [Use a bounded report for the array step](/foldy/docs/source-parity.md).

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## Your decision

Twelve comparable pairs give a mean gain of two copies with a 95% confidence interval from 0.59 to 3.41. The shelf sells two per shift. What can you tell the owner?

The experiment supports a positive average gain under its assumptions. The interval includes gains smaller and larger than two. We still risk losing sales if we remove the shelf. Agree on a tolerable loss and a plan for gathering additional evidence before the next test.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Stats.histogram`](/foldy/docs/reference/stats/Stats.histogram.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
