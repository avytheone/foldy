# Invitations and purchases

In a separate trial, staff randomly invited eight of thirteen visitors to try the booth. Six of those eight bought a record. Just one of the other five did.

## Keep the denominators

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

`Stats.fisherExact` conditions on the table margins. Its two-sided p-value sums probabilities of tables no more probable than the observed table under independence. Here **p = 0.103**. A large estimated odds ratio and substantial uncertainty can coexist in a sample of thirteen. [invitations.ts](../examples/invitations.ts) also fits the same comparison with logistic regression.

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
