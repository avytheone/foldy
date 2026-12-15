import { Effect } from "effect"
import { Frame, Rows } from "@foldy/frame"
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
    const pair = data.pipe(Rows.where($ => $.mix.eq(mix).or($.mix.eq("current"))))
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
