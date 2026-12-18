# Invitations and purchases

A **proportion** answers “how many out of how many?” To compare two success rates, keep the successes and failures for each group. A bigger count can come from more attempts, and a high rate based on very few attempts can change quickly.

**Proportions and sample size**. A retry recovered 5 of 10 failures on host A and 20 of 100 on B.

- Recoveries → B · 20. More requests recovered on B. There were also ten times as many chances.
- Share recovered → A · 50% / B · 20%. The share is higher on A. Reclassifying one result there changes it by ten percentage points.

In a separate trial, staff randomly invited eight of thirteen visitors to try the booth. Six of those eight bought a record. Just one of the other five did.

## Keep the denominators

A **probability** compares successes with all attempts. **Odds** compare successes with failures. An **odds ratio** compares those odds across groups. Keep the four counts so you can also report the change in ordinary percentages.

**Probability and odds**. An automated repair worked on 6 jobs and failed on 2.

- Share → 75%. Six out of eight succeeded. The denominator includes every attempt.
- Odds → 3 to 1. Six successes for two failures give three successes per failure.

| Visitors | Bought | Did not buy | Purchase rate |
| --- | ---: | ---: | ---: |
| Invited | 6 | 2 | 75% |
| Others | 1 | 4 | 20% |

The difference is **55 percentage points**. The ratio of rates is **3.75**. Odds divide purchases by non-purchases, so the odds ratio is **(6 / 2) / (1 / 4) = 12**. Calling that “twelve times as likely to buy” would overstate the comparison.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const visits = Frame.fromRows(Array.from({ length: 13 }, (_, i) => ({
  invited: i < 8,
  bought: i < 6 || i === 8,
})))
const report = visits.pipe(Stats.fisherExact({
  group: $ => $.invited, success: $ => $.bought,
}))
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

**Fisher’s exact test** is useful when there are only a few people in each group. Imagine keeping the same seven buyers and randomly handing out the eight invitations again. How unusual is it for six buyers to be among the invitees?

`Stats.fisherExact` considers tables with the same totals for invitations and purchases. The two-sided [p-value](/foldy/docs/mean-tests/#compare-matched-shifts) includes all tables that would be equally or less likely under independence. Here **p = 0.103**. With thirteen visitors a large difference in observed rates still leaves considerable uncertainty. [invitations.ts](/foldy/docs/examples/stats/invitations.md) runs the same comparison with logistic regression.

## Check the expected counts

For a larger table, call `Stats.chiSquareTest` with `row` and `column` selectors. Read `rows` and `columns` to identify the categories in first-seen order. Look at `observed` and `expected` alongside the p-value. Under independence, the expected count in each cell is the row total multiplied by the column total and divided by `n`.

The smallest expected count here is only **2.31**. The large-sample chi-square approximation is questionable, so the example reports Fisher’s exact test. For a 2 by 2 table `correction: true` requests Yates’ correction. `cramersV` measures association using the uncorrected statistic.

## Compare one rate with a benchmark

Suppose the shop had instead set a fixed 50% target for invited visitors. The binomial model treats visits as independent trials with a common purchase probability.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const invited = Frame.fromRows(Array.from({ length: 8 }, (_, i) => ({ bought: i < 6 })))
const report = Stats.binomialTest(invited, { success: $ => $.bought, probability: 0.5 })
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

Six out of eight gives a two-sided exact **p = 0.289** and a wide Clopper–Pearson interval. This answers a different question from the comparison with the five other visitors. If the benchmark was estimated from those five people, keep both groups in the analysis.

For details on two-sided probabilities, see [Fisher’s test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.fisher_exact.html) and the [exact binomial test](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html).

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.fisherExact`](/foldy/docs/reference/stats/Stats.fisherExact.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Stats.binomialTest`](/foldy/docs/reference/stats/Stats.binomialTest.md)
