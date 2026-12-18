import { Distribution } from "@foldy/stats"
import { Effect } from "effect"

export const mean = 200
export const stdDev = 30
export const latency = await Effect.runPromise(
  Distribution.normal({ mean, stdDev }),
)
