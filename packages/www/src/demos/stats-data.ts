import { Effect, Schema } from "effect"
import { Columns, Frame } from "@foldy/frame"
import { Distribution, Stats } from "@foldy/stats"
import { audience } from "../../../stats/examples/audience.ts"
import { coverage } from "../../../stats/examples/booth-hours.ts"
import { forecast } from "../../../stats/examples/forecast.ts"
import { pairedSales } from "../../../stats/examples/paired-sales.ts"
import { pilot, regular } from "../../../stats/examples/pilot.ts"
import { risk } from "../../../stats/examples/stock-risk.ts"

const steps = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => i + from)

const trial = pilot.pipe(
  Columns.select($ => ({
    week: $.week, visitors: $.visitors, plays: $.plays,
    booth: $.booth, plain: $.plain, gain: $.booth.sub($.plain),
  })),
  Frame.collect,
)

const inventory = Effect.gen(function*() {
  const rate = 6
  const law = yield* Distribution.poisson({ rate })
  // One final bin holds the whole upper tail so no demand disappears off the plot.
  const bins = steps(0, 16).map(n => n === 16 ? law.survival(15) : law.pmf(n))
  const plans = yield* Effect.forEach(steps(3, 15), stock => risk(rate, stock))
  return { bins, plans }
})

const pairs = Effect.forEach(steps(0, 4), target => pairedSales(target).pipe(
  Effect.map(({ n, estimate, confidenceInterval, pValue }) => ({
    n, target, estimate, lower: confidenceInterval.lower!, upper: confidenceInterval.upper!, pValue,
  })),
))

class Plays extends Stats.Ols("side-b/Plays", {
  version: 1, requires: { plays: Schema.Number }, trainOnly: { booth: Schema.Number },
  response: $ => $.booth, predictors: $ => ({ plays: $.plays }),
}) {}

const scatter = Effect.forEach([false, true], includeLaunch => Effect.gen(function*() {
  const { n, r, rho, tau } = yield* audience(includeLaunch)
  const fit = yield* Plays.fit(includeLaunch ? pilot : regular)
  return { n, r, rho, tau, intercept: fit.intercept!.estimate, slope: fit.coefficients.plays.estimate }
}))

const predictions = Effect.gen(function*() {
  const fit = yield* forecast
  return yield* Effect.forEach(steps(18, 45), visitors => Effect.gen(function*() {
    const predictors = { visitors }
    const { estimate, confidenceInterval: mean } = yield* Stats.estimate(fit, { predictors })
    const { confidenceInterval: next } = yield* Stats.estimate(fit, { predictors, interval: "prediction" })
    return { visitors, estimate, mean: [mean.lower!, mean.upper!] as const, next: [next.lower!, next.upper!] as const }
  }))
})

// All chart geometry and labels use the same examples and Effect programs as the guide.
export const { weeks, stock, tests, relationships, bands, schedule } = await Effect.runPromise(
  Effect.all({ weeks: trial, stock: inventory, tests: pairs, relationships: scatter, bands: predictions, schedule: coverage })
    .pipe(Effect.provide(Frame.local)),
)
