import { Effect } from "effect"
import { Frame, Rows } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { pilot, regular } from "./pilot.ts"

// The launch is a different selling condition. Use the full fit to measure
// its influence, then look for serial structure on ordinary weeks alone.
export const errors = Effect.gen(function*() {
  const { diagnostics } = yield* pilot.pipe(Stats.olsInfluence({
    key: $ => $.week, response: $ => $.booth, predictors: $ => ({ visitors: $.visitors }),
  }))
  const mostInfluential = yield* diagnostics.pipe(
    Rows.orderBy($ => [$.cooksDistance.desc()]),
    Frame.limit(1),
    Frame.collect,
  )
  const { diagnostics: weekly } = yield* regular.pipe(Stats.olsInfluence({
    key: $ => $.week, response: $ => $.booth, predictors: $ => ({ visitors: $.visitors }),
  }))
  const serial = yield* Stats.autocorrelation(weekly, { time: $ => $.key, value: $ => $.residual, lags: 3 })
  return { mostInfluential: mostInfluential[0], lags: serial.lags }
})

if (import.meta.main) console.log(await Effect.runPromise(errors.pipe(Effect.provide(Frame.local))))
