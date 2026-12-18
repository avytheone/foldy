import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { Effect } from "effect"

export const timings = Frame.fromRows([
  { kb: 100, clients: 1, ms: 42 }, { kb: 100, clients: 5, ms: 63 },
  { kb: 100, clients: 9, ms: 97 }, { kb: 300, clients: 1, ms: 62 },
  { kb: 300, clients: 5, ms: 138 }, { kb: 300, clients: 9, ms: 205 },
  { kb: 500, clients: 1, ms: 87 }, { kb: 500, clients: 5, ms: 213 },
  { kb: 500, clients: 9, ms: 348 },
])

const fit = await Effect.runPromise(timings.pipe(
  Stats.ols({
    response: $ => $.ms,
    predictors: $ => ({ kb: $.kb, load: $.kb.mul($.clients) }),
  }),
  Effect.provide(Frame.local),
))

export const estimate = (kb: number, clients: number) =>
  Stats.estimate(fit, { predictors: { kb, load: kb * clients } })
