import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Forecast } from "@foldy/forecast"
import { Stats } from "@foldy/stats"

// These tiny, independent examples are evaluated at build time. Keep both
// histograms on the same scale so that a change in height means a change in count.
function histogram(ms: number[], edges: number[]) {
  return Frame.fromRows(ms.map(ms => ({ ms }))).pipe(
    Frame.summarize($ => ({ bins: Stats.histogram($.ms, { breaks: edges, closed: "left", tails: "keep" }) })),
    Frame.collect,
    Effect.map(([row]) => {
      if (!row || row.bins[0] || row.bins.at(-1)) throw new Error("Observation outside the illustrated range")
      return { values: row.bins.slice(1, -1), edges }
    }),
  )
}

export const services = [[90, 90, 90, 90, 110, 110, 110, 110], [50, 50, 50, 50, 50, 50, 50, 450]]
export const machines = [
  { labels: ["A", "B", "C", "D"], values: [40, 50, 60, 170] },
  { labels: ["B", "C", "B", "C"], values: [50, 60, 50, 60] },
]
// Four observations are small enough to enumerate every possible resample
// with its multiplicity. For the shop data the guide uses Stats.bootstrapMean.
const times = machines[0]!.values
export const means = times.flatMap(a => times.flatMap(b => times.flatMap(c =>
  times.map(d => (a + b + c + d) / 4))))

export const readings = [40, 40, 40, 40, 40, 40, 103]
const series = Forecast.series({
  requires: { step: Schema.Number, ms: Schema.Number },
  time: $ => $.step, value: $ => $.ms, maxRows: readings.length,
})
const history = Frame.fromRows(readings.map((ms, step) => ({ step, ms })))
const windows = Effect.forEach([1, 3, 7], window => Effect.gen(function*() {
  const model = Forecast.MovingAverage("examples/Latency/" + window, { ...series, version: 1, window })
  const fitted = yield* model.fit(history)
  return { window, prediction: (yield* fitted.total({ horizon: 1 })).prediction }
}))

export const plots = await Effect.runPromise(Effect.all({
  services: Effect.forEach(services, values => histogram(values, [0, 100, 200, 300, 400, 500])),
  bootstrap: histogram(means, [40, 60, 80, 100, 120, 140, 160, 180]),
  windows,
}).pipe(Effect.provide(Frame.local)))

// A deliberately specified AR(1) rule, not a fit to three observations.
export const queues = [36, 20, 4].map(now => {
  const path = [now]
  for (let i = 0; i < 3; i++) path.push(20 + (path[i]! - 20) / 2)
  return path
})
