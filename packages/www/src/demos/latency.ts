import { Effect } from "effect"
import { Distribution } from "@foldy/stats"
import { mean, stdDev, latency as law } from "./home/response.ts"

// The front profile supplies both the density and the tail probabilities.
// The profiles behind it show how the density changes with the spread.
export const latency = await Effect.runPromise(Effect.gen(function*() {
  const scale = 146 / law.pdf(mean)
  const thresholds = Array.from({ length: 41 }, (_, i) => {
    const ms = 100 + i * 5
    return { ms, probability: law.survival(ms), height: law.pdf(ms) * scale }
  })
  const from = 80, to = 320
  const profiles = yield* Effect.forEach(Array.from({ length: 23 }, (_, i) => i / 22), depth =>
    Distribution.normal({ mean, stdDev: stdDev - 12 * depth }).pipe(
      Effect.map(profile => Array.from({ length: 1 + (to - from) / 2 }, (_, i) => +(scale * profile.pdf(from + i * 2)).toFixed(2))),
    ))
  return { mean, stdDev, from, to, thresholds, profiles }
}))
