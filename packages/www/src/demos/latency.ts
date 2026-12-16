import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

// The front profile supplies both the density and the tail probabilities.
// The profiles behind it show how the density changes with the spread.
export const latency = await Effect.runPromise(Effect.gen(function*() {
  const mean = 200
  const stdDev = 30
  const law = yield* Distribution.normal({ mean, stdDev })
  const scale = 146 / law.pdf(mean)
  const thresholds = Array.from({ length: 41 }, (_, i) => {
    const ms = 100 + i * 5
    return { ms, probability: law.survival(ms), height: law.pdf(ms) * scale }
  })
  const profiles = yield* Effect.forEach(Array.from({ length: 23 }, (_, i) => i / 22), depth =>
    Distribution.normal({ mean, stdDev: stdDev - 12 * depth }).pipe(
      Effect.map(profile => Array.from({ length: 101 }, (_, i) => +(scale * profile.pdf(100 + i * 2)).toFixed(2))),
    ))
  return { mean, stdDev, thresholds, profiles }
}))
