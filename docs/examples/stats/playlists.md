# Choose a playlist

The staff mix adds three minutes on average. Its comparison with the current mix still has a p-value below 0.05 after adjusting for both planned comparisons.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/stats/examples/playlists.ts
```

[stats/examples/playlists.ts](https://github.com/avytheone/foldy/blob/main/packages/stats/examples/playlists.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// Each visitor tried exactly one randomly assigned playlist.
// The two comparisons against the current mix were chosen in advance.
const minutes = {
  current: [4, 6, 5, 9, 6, 3, 5, 6],
  staff: [8, 7, 9, 7, 12, 9, 10, 6],
  guests: [6, 9, 5, 7, 9, 5, 8, 7],
}
export const sessions = Frame.fromRows(Object.entries(minutes).flatMap(([mix, times]) =>
  times.map(minutes => ({ mix, minutes })),
))

export const playlists = Frame.withMaterialized(sessions, data => Effect.gen(function*() {
  const overall = yield* Stats.anova(data, { value: $ => $.minutes, group: $ => $.mix })
  const ranked = yield* Stats.kruskalWallis(data, { value: $ => $.minutes, group: $ => $.mix })
  const comparisons = yield* Effect.forEach(["staff", "guests"], mix => Effect.gen(function*() {
    const pair = data.pipe(Frame.where($ => $.mix.eq(mix).or($.mix.eq("current"))))
    const difference = yield* Stats.independentTTest(pair, { value: $ => $.minutes, group: $ => $.mix.eq(mix) })
    const ranks = yield* Stats.mannWhitney(pair, { value: $ => $.minutes, group: $ => $.mix.eq(mix) })
    return { mix, minutes: difference.estimate, p: difference.pValue, superiority: ranks.superiority }
  }))
  const adjusted = yield* Stats.adjustPValues(comparisons.map(c => c.p), { method: "holm" })
  return {
    means: overall.groups, anovaP: overall.pValue, rankP: ranked.pValue,
    comparisons: comparisons.map((c, i) => ({ ...c, holmP: adjusted[i] })),
  }
}))

if (import.meta.main) console.log(await Effect.runPromise(playlists.pipe(Effect.provide(Frame.local))))
```

When comparing three or more independent groups, ANOVA asks whether the differences between their averages stand out against the variation inside each group. You need a group label and a measurement per subject. Finding a difference is only the first step toward picking a winner.

[Comparing playlists](/foldy/docs/groups-and-ranks.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.withMaterialized`](/foldy/docs/reference/frame/Frame.withMaterialized.md) · [`Stats.anova`](/foldy/docs/reference/stats/Stats.anova.md) · [`Stats.kruskalWallis`](/foldy/docs/reference/stats/Stats.kruskalWallis.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`expr.or`](/foldy/docs/reference/frame/expr.or.md) · [`Stats.independentTTest`](/foldy/docs/reference/stats/Stats.independentTTest.md) · [`Stats.mannWhitney`](/foldy/docs/reference/stats/Stats.mannWhitney.md) · [`Stats.adjustPValues`](/foldy/docs/reference/stats/Stats.adjustPValues.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
