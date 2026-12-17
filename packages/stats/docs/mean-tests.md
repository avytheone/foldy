# Is the gain large enough?

A **paired t-test** compares the average change with a target. Run both versions on the same inputs and keep the differences, one per independent pair. Decide how much improvement would justify the change before seeing the results.

<!-- idea:paired -->

Selling more records is a good start. To keep the booth, Side B needs to sell more than the two copies the old shelf would have sold.

## Compare matched shifts

A **confidence interval** shows which sizes of the average effect are compatible with your data under the assumptions of the test. If the interval spans the minimum useful gain, you still have a decision to make. More independent pairs can narrow it.

<!-- idea:uncertainty -->

Pick a target on the plot. Each dot is a week. The line shows the 95% confidence interval for the mean difference. Only the comparison changes when you move the target.

<!-- interactive -->

A **p-value** answers a question like “If there is no average gain, how often would a repeat experiment produce a test result this extreme or more extreme?” The assumption we check against the data is called the **null hypothesis**. To test whether the booth pays for itself, we can use two extra sales as the benchmark.

<!-- idea:p-value -->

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
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

Each row holds both shifts from one week. `pairedTTest` subtracts `y` from `x`, then tests the mean difference. The launch night has a missing match and contributes to `dropped`. Twelve independent pairs give 11 degrees of freedom.

The question “above two?” calls for `alternative: "greater"` and `nullValue: 2`. It gives **p = 0.5**. Its interval has a lower limit and `upper: null`. The chart uses two-sided tests throughout so that it can compare both directions. Set the direction and threshold before seeing the results.

## Choose the unit of analysis

| Design | Method | Quantity tested |
| --- | --- | --- |
| One gain already recorded per week | `Stats.tTest` with `value` | Mean gain minus `nullValue` |
| Two measurements on the same unit | `Stats.pairedTTest` with `x` and `y` | Mean of `x − y` minus `nullValue` |
| Different visitors in two groups | `Stats.independentTTest` with `value` and boolean `group` | True-group mean minus false-group mean minus `nullValue` |

The reported `estimate` stays in the original units. `cohensD` divides the difference from the chosen null by a standard deviation. For matched data it uses the standard deviation of differences. For independent groups it uses the pooled standard deviation, even when the test uses Welch's standard error.

For very large readings, pass both columns to `pairedTTest`. Foldy accumulates pair differences and subtracts the target before rounding. Computing `x - y` yourself can erase small differences between pairs. A displayed `estimate` equal to the target can still have a nonzero t statistic.

## Check the design first

A paired t-test assumes independent pairs and, for exact small-sample inference, normally distributed differences. Inspect the weekly gains and the assignment process. A busy Saturday paired with a quiet Monday every week could confound the estimate if the booth always went to Saturday.

For independent groups the default is [Welch’s test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ttest_ind.html). Use `variance: "pooled"` only if a common variance is justified. When signs and ranks are more meaningful, read [groups and ranks](groups-and-ranks.md). [paired-sales.ts](../examples/paired-sales.ts) computes both targets and a signed-rank comparison from one snapshot.

[Why a record shop? Introduction to the Side B course](../../frame/docs/side-b.md)
