# Is the gain large enough?

A **paired t-test** compares the average change with a target. Run both versions on the same inputs and keep the differences, one per independent pair. Decide how much improvement would justify the change before seeing the results.

<!-- idea:paired -->

Side B has room for a permanent listening booth only if the owner removes a shelf. During the trial a portable booth fits in a spare corner, so both shifts keep the shelf. Each week the shop picks two comparable shifts and assigns the booth to one at random.

The shelf brings in two sales per shift. Treat that figure as fixed and assume equal margins per record. Before looking at the data, the owner writes down the condition for replacing it. The booth must add **more than two sales per shift on average**.

## Compare matched shifts

A **confidence interval** shows which sizes of the average effect are compatible with your data under the assumptions of the test. If the interval spans the minimum useful gain, you still have a decision to make. More independent pairs can narrow it.

<!-- idea:uncertainty -->

Suppose you can show that the mean gain differs from zero. Is that enough to replace the shelf? Try 0 and then 2. Each dot is a weekly difference. The bar is a two-sided 95% confidence interval. The red line marks the value we test against, allowing deviations in either direction.

<!-- interactive -->

Here the **null hypothesis** says the true mean gain equals the selected target. A target of 0 tests for any change. A target of 2 tests for a departure from the break-even point. Suppose the hypothesis and the test assumptions hold. The two-sided **p-value** is the probability of getting a t statistic at least as far from zero as the one we observed, in either direction.

<!-- idea:p-value -->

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

For independent groups the default is [Welch’s test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ttest_ind.html). Use `variance: "pooled"` only if a common variance is justified. When signs and ranks are more meaningful, read [groups and ranks](groups-and-ranks.md). [paired-sales.ts](../examples/paired-sales.ts) computes both targets and a signed-rank comparison from one snapshot.

[Why a record shop? Introduction to the Side B course](../../frame/docs/side-b.md)
