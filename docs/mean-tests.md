# Is the gain large enough?

A **paired t-test** compares the average change with a target. Run both versions on the same inputs and keep the differences, one per independent pair. Decide how much improvement would justify the change before seeing the results.

**Paired t-test**. On the same three files a parser took 10, 20, 90 ms before a patch and 9, 18, 87 ms after.

- Compare files → 10–90 ms. The biggest file takes much longer in either version. Its size hides the effect of the patch.
- Match by file → 1, 2, 3 ms saved. The paired test uses these three differences. The mean gain is 2 ms. More independent files would help pin it down.

Side B has room for a permanent listening booth only if the owner removes a shelf. During the trial a portable booth fits in a spare corner, so both shifts keep the shelf. Each week the shop picks two comparable shifts and assigns the booth to one at random.

The shelf brings in two sales per shift. Treat that figure as fixed and assume equal margins per record. Before looking at the data, the owner writes down the condition for replacing it. The booth must add **more than two sales per shift on average**.

## Compare matched shifts

A **confidence interval** shows which sizes of the average effect are compatible with your data under the assumptions of the test. If the interval spans the minimum useful gain, you still have a decision to make. More independent pairs can narrow it.

**Confidence interval and practical benefit**. Suppose a test gives a 95% confidence interval of 1 to 4 ms for the mean saving. What does the release need?

- Any saving → Above zero. The entire range is positive. Under the test assumptions the evidence supports an improvement.
- At least 3 ms → Still uncertain. The range also includes savings of 1 and 2 ms. Shipping costs might outweigh a gain that small.

Suppose you can show that the mean gain differs from zero. Is that enough to replace the shelf? Try 0 and then 2. Each dot is a weekly difference. The bar is a two-sided 95% confidence interval. The red line marks the value we test against, allowing deviations in either direction.

[Open the interactive example](/foldy/docs/mean-tests/#demo-mean-tests)

Here the **null hypothesis** says the true mean gain equals the selected target. A target of 0 tests for any change. A target of 2 tests for a departure from the break-even point. Suppose the hypothesis and the test assumptions hold. The two-sided **p-value** is the probability of getting a t statistic at least as far from zero as the one we observed, in either direction.

**p-value and the null hypothesis**. A load balancer sends each request independently to A or B with equal probability. How surprising is this split in ten requests?

- 8 to A, 2 to B → About 11%. Under equal routing, a split at least this uneven in either direction occurs in about 11 of 100 batches.
- All 10 to A → About 0.2%. All ten landing on the same host is rare under the rule. This is a reason to investigate. The number says nothing about the probability of a bug.

This calculation treats the weeks as independent. An exact small-sample t-test assumes normally distributed differences. With twelve pairs of integer counts, treat the calculation as an approximation.

With the target at zero, the two-sided p-value is about **0.0096**. If the true mean gain were zero and the model assumptions held, a t statistic at least this extreme in either direction would be unusual. The p-value does not give the probability that the booth works.

The mean gain is **2** and the interval is **0.59 to 3.41**. Plausible gains lie on both sides of the break-even point. The data support an increase, but the shop still risks losing sales by giving up the shelf.

## Test the decision you planned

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
  x: $ => $.booth, y: $ => $.plain,
  nullValue: 2, alternative: "greater",
}))
const result = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
const { n, dropped, estimate, df, pValue } = result
console.log(JSON.stringify({ n, dropped, estimate, df, pValue }))
```

```json
{"n":12,"dropped":1,"estimate":2,"df":11,"pValue":0.5}
```

Each row holds both shifts from one week. `Stats.pairedTTest` subtracts `y` from `x`, then tests the mean difference. The launch night has a missing match and contributes to `dropped`. Twelve independent pairs give 11 degrees of freedom.

The question “above two?” calls for `alternative: "greater"` and `nullValue: 2`. It gives **p = 0.5**. Its interval has a lower limit and `upper: null`. The chart uses two-sided tests throughout so that it can compare both directions. Set the direction and threshold before seeing the results.

## Tell the owner

“Sales went up. Our best estimate is two extra records per shift. That just covers the shelf. We cannot confidently promise any more.” If remodeling is costly, keep the shelf and set a date in advance for a new comparison on fresh pairs of shifts.

<details>
<summary>Check your reasoning. Why does the plot give p = 1 at two while the program gives p = 0.5?</summary>

The observed mean equals the target. The t statistic is zero. Half of a symmetric reference distribution lies to its right. In a two-sided comparison every possible value is at least as far from zero as the observed statistic. Both tests use the same twelve pairs.

</details>

## Choose the unit of analysis

| Design | Method | Quantity tested |
| --- | --- | --- |
| One gain already recorded per week | `Stats.tTest` with `value` | Mean gain minus `nullValue` |
| Two measurements on the same unit | `Stats.pairedTTest` with `x` and `y` | Mean of `x − y` minus `nullValue` |
| Different visitors in two groups | `Stats.independentTTest` with `value` and boolean `group` | True-group mean minus false-group mean minus `nullValue` |

The reported `estimate` stays in the original units. `cohensD` divides the difference from the chosen null by a standard deviation. For matched data it uses the standard deviation of differences. For independent groups it uses the pooled standard deviation, even when the test uses Welch's standard error.

For very large readings, pass both columns to `Stats.pairedTTest`. Foldy accumulates pair differences and subtracts the target before rounding. Computing `x - y` yourself can erase small differences between pairs. A displayed `estimate` equal to the target can still have a nonzero t statistic.

## Check the design first

Inspect the weekly gains and the assignment process. A busy Saturday paired with a quiet Monday every week could confound the estimate if the booth always went to Saturday.

For independent groups the default is [Welch’s test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ttest_ind.html). Use `variance: "pooled"` only if a common variance is justified. When signs and ranks are more meaningful, read [groups and ranks](/foldy/docs/groups-and-ranks.md). [paired-sales.ts](/foldy/docs/examples/stats/paired-sales.md) computes both targets and a signed-rank comparison from one snapshot.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.pairedTTest`](/foldy/docs/reference/stats/Stats.pairedTTest.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
