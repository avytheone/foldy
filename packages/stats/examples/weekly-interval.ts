import { Effect } from "effect"
import { Stats } from "@foldy/stats"

// One row per trading day. The promotion in week 12 ran for three days.
const days = Array.from({ length: 12 }, (_, i) => ({ week: i + 1, bulkShare: i === 11 ? 1 : 0 }))
days.push({ week: 12, bulkShare: 1 }, { week: 12, bulkShare: 1 })

const interval = await Effect.runPromise(Stats.bootstrapMean(days, {
  value: day => day.bulkShare,
  clusterBy: day => day.week,
  resamples: 5000,
  random: { seed: 64723 },
  interval: { confidence: 0.95 },
}))

const target = 0.1
const decision = interval.lower > target ? "above-target" : interval.upper <= target ? "within-target" : "inconclusive"
console.log({ ...interval, decision })
