import { Effect } from "effect"
import { Frame, Series } from "@foldy/frame"

// How many days should we allow for 90% of shipments? One arrival date is unknown.
const leadDays = Series.fromValues([2, 4, null, 10, 20])
const estimates = Effect.all({
  observed: Series.quantile(leadDays, 0.9, { method: "nearestRank", empty: "null" }),
  interpolated: Series.quantile(leadDays, 0.9, { method: "linear", empty: "null" }),
})

console.log(JSON.stringify(await Effect.runPromise(estimates.pipe(Effect.provide(Frame.local))), null, 2))
