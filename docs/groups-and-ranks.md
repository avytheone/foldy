# Comparing playlists

When comparing three or more independent groups, **ANOVA** asks whether the differences between their averages stand out against the variation inside each group. You need a group label and a measurement per subject. Finding a difference is only the first step toward picking a winner.

**ANOVA and variation within groups**. Three storage engines average 10, 14 and 18 ms. How distinct do they look on three runs each?

- Steady runs → 9–11 · 13–15 · 17–19 ms. Each engine stays close to its mean. A 4 ms gap stands out.
- Noisy runs → 2–18 · 6–22 · 10–26 ms. Same means, much wider spread within each group. It is harder to distinguish the engines.

Start by comparing the means and looking at the spread within each group. Then ask how unusual a difference this large would be if the underlying means were equal. That is the question behind the [p-value](/foldy/docs/mean-tests/#compare-matched-shifts).

Twenty-four visitors each listen to one randomly assigned mix. Staff want to know whether a new selection keeps people listening longer than the current one.

## Compare three groups

Record one duration per visitor. Eight visitors hear each mix. The two comparisons planned in advance are staff versus current and guests versus current.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const mixes = {
  current: [4, 6, 5, 9, 6, 3, 5, 6],
  staff: [8, 7, 9, 7, 12, 9, 10, 6],
  guests: [6, 9, 5, 7, 9, 5, 8, 7],
}
const sessions = Frame.fromRows(Object.entries(mixes).flatMap(([mix, times]) =>
  times.map(minutes => ({ mix, minutes })),
))
const report = sessions.pipe(Stats.anova({ value: $ => $.minutes, group: $ => $.mix }))
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

The group means are **5.5**, **8.5** and **7** minutes. The one-way ANOVA p-value is about **0.010**. It tests equality of all group means. It cannot tell you which pairs differ. `etaSquared` gives the share of the total sample variation between groups.

The classical F reference assumes independent observations, a common variance and normal errors. Skew, outliers or repeated sessions from one visitor deserve attention before interpreting the result.

## Keep the family of comparisons together

Every extra test is another opportunity to mistake chance for a discovery. For **multiple comparisons**, list the comparisons you plan to report together, then adjust their p-values as a set. Include the disappointing results too.

**Multiple comparisons**. The smallest p-value in a report is 0.03. Set a 5% threshold and try the Bonferroni correction.

- 1 test → 0.03. For a single planned test the value is below the threshold. Check the size of the effect next.
- 20 tests → 0.60. Multiply by the number of tests in the family. The best-looking result no longer clears the threshold.

[playlists.ts](/foldy/docs/examples/stats/playlists.md) compares each new mix with the current one using Welch’s t-test. Within each pair, the new mix has `group: true`. Adjust the two planned p-values together.

```ts
import { Effect } from "effect"
import { Stats } from "@foldy/stats"

const comparisons = [0.005971330459067825, 0.0978806654978433]
const adjusted = await Effect.runPromise(Stats.adjustPValues(comparisons, { method: "holm" }))
console.log(adjusted) // Same order as the input
```

| New mix | Mean difference | Raw p | Holm p |
| --- | ---: | ---: | ---: |
| Staff | +3 min | 0.0060 | 0.0119 |
| Guests | +1.5 min | 0.0979 | 0.0979 |

With a 5% family-wise error budget, only the staff comparison clears the threshold. Uncertainty about the guest mix remains. These are adjusted p-values. Any confidence intervals from the two individual tests still have their original, per-comparison coverage.

`holm` and `bonferroni` control the chance of at least one false rejection in the family. For a screening study, `benjamini-hochberg` controls the expected false discovery proportion under independence or suitable positive dependence. `benjamini-yekutieli` permits general dependence and usually rejects fewer hypotheses. [Compare adjustment methods in statsmodels](https://www.statsmodels.org/stable/generated/statsmodels.stats.multitest.multipletests.html).

## When ordering matters more than minutes

A **rank** is a value’s place in the sorted list. Rank tests help when it matters which group tends to score higher and a few very large values distort the mean. Ranks alone cannot tell you how many seconds you saved.

**Ranks and outliers**. Cache A takes 1, 2 and 90 ms. Cache B takes 3, 4 and 5 ms. Which looks faster?

- Mean time → B · 4 ms. A averages 31 ms. A single stall is costly if you pay for the total time.
- Order of finishes → A A B B B A. A takes the first two places. Changing 90 to 900 leaves the order intact. Six runs alone give little certainty.

- **Two independent groups**. `Stats.mannWhitney` reports U for the true group. Its `superiority` is the sample fraction of all cross-group pairs where that group wins, giving half credit to ties. For staff versus current it is **0.898**.
- **Several independent groups**. `Stats.kruskalWallis` compares mean ranks with a tie correction and a chi-square reference. Small groups make the approximation less reliable.
- **Matched measurements**. `Stats.wilcoxon` ranks absolute nonzero differences and uses their signs. It assumes independent pairs with symmetric differences under the null. The [booth trial](/foldy/docs/examples/stats/paired-sales.md) has one zero gain, leaving eleven signed differences.

Rank tests address ordering or a shift under additional assumptions. If shapes differ, do not interpret a rejection as a difference in medians alone. Choose the estimand before testing. The [reference](/foldy/docs/stats-api.md) lists the exact enumeration limits and tie conventions.

[Why a record shop? Introduction to the Side B course](/foldy/docs/side-b.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Stats.anova`](/foldy/docs/reference/stats/Stats.anova.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Stats.adjustPValues`](/foldy/docs/reference/stats/Stats.adjustPValues.md)
