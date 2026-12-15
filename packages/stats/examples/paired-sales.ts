import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { pilot } from "./pilot.ts"

// The shelf displaced by the booth used to sell two copies per shift.
export const pairedSales = (target: number) => pilot.pipe(Stats.pairedTTest({
  x: $ => $.booth, y: $ => $.plain, nullValue: target,
}))

if (import.meta.main) {
  const report = Frame.withMaterialized(pilot, snapshot => Effect.all({
    improvement: Stats.pairedTTest(snapshot, { x: $ => $.booth, y: $ => $.plain }),
    breakEven: Stats.pairedTTest(snapshot, { x: $ => $.booth, y: $ => $.plain, nullValue: 2, alternative: "greater" }),
    signedRanks: Stats.wilcoxon(snapshot, { x: $ => $.booth, y: $ => $.plain }),
  }))
  const { improvement, breakEven, signedRanks } = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
  console.log({
    pairs: improvement.n, dropped: improvement.dropped, extraCopies: improvement.estimate,
    interval: improvement.confidenceInterval, pAgainstZero: improvement.pValue,
    pAboveTwo: breakEven.pValue, signedRankP: signedRanks.pValue,
  })
}
