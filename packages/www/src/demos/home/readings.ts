// This module runs on the server. Ship plot coordinates and results to the
// browser, keeping the native executor and statistics library off the first load.
import { Frame } from "@foldy/frame"
import { Effect } from "effect"
import { latency } from "../latency.ts"
import { byHour, traffic } from "./traffic.ts"
import { estimate, timings } from "./model.ts"
import { predict } from "./forecast.ts"

export const readings = await Effect.runPromise(Effect.gen(function*() {
  const hours = Array.from({ length: 24 }, (_, i) => i)
  const totals = yield* Effect.forEach(hours, hour => byHour(hour).pipe(
    Effect.map(([row]) => {
      if (row?.visits == null) throw new Error("Missing hour " + hour)
      return { input: hour, result: row.visits }
    }),
  ))
  const risk = latency.thresholds.map(t => ({ input: t.ms, result: +(100 * t.probability).toFixed(2) }))

  const sizes = Array.from({ length: 21 }, (_, i) => 100 + i * 20)
  const surface = yield* Effect.forEach(Array.from({ length: 9 }, (_, i) => i + 1), clients =>
    Effect.forEach(sizes, kb => estimate(kb, clients).pipe(
      Effect.map(point => ({ kb, clients, ms: point.estimate })),
    )))
  const delays = surface[4]!.map(p => ({ input: p.kb, result: Math.round(p.ms) }))

  const future = yield* predict(14)
  const predictions = future.map(({ horizon, prediction, lower, upper }) => {
    if (lower === null || upper === null) throw new Error("Missing prediction interval at step " + horizon)
    return { input: horizon, result: Math.round(prediction), lower: Math.round(lower), upper: Math.round(upper) }
  })

  return {
    traffic: yield* Frame.collect(traffic), totals, risk, timings: yield* Frame.collect(timings),
    surface, delays, future, predictions,
  }
}).pipe(Effect.provide(Frame.local)))
