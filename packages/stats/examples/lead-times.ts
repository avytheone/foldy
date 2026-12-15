import { Effect } from "effect"
import { Agg, Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

const deliveries = Frame.fromRows([
  { days: 2 }, { days: 4 }, { days: null }, { days: 10 }, { days: 20 },
])

const report = deliveries.pipe(
  Frame.summarize($ => ({
    measured: Agg.countWhere($.days.isNotNull()),
    median: Agg.quantile($.days, 0.5, { method: "linear" }),
    p90: Agg.quantile($.days, 0.9, { method: "linear" }),
    bins: Stats.histogram($.days, { breaks: [3, 7, 10], closed: "left", tails: "keep" }),
  })),
  Frame.collect,
)

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))))
