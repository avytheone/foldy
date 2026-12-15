import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// One row per trading day. The promotion in week 12 ran for three days.
const days = Array.from({ length: 12 }, (_, i) => ({ week: i + 1, bulkShare: i === 11 ? 1 : 0 }))
days.push({ week: 12, bulkShare: 1 }, { week: 12, bulkShare: 1 })

const report = Frame.fromRows(days).pipe(Stats.bootstrapMean({
  value: $ => $.bulkShare,
  clusterBy: $ => $.week,
  maxRows: 14,
  resamples: 5000,
  random: { seed: 64723 },
  interval: { confidence: 0.95 },
}))
const interval = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))

const target = 0.1
const decision = interval.lower > target ? "above-target" : interval.upper <= target ? "within-target" : "inconclusive"
console.log({ ...interval, decision })
