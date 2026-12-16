import { Effect, Schema } from "effect"
import { Agg, Expr, Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"

// The shop starts keeping track of booth hours and staff coverage.
const shifts = Frame.fromRows([
  { host: false, hours: 2, sales: 4 }, { host: false, hours: 3, sales: 5 },
  { host: false, hours: 2, sales: 6 }, { host: false, hours: 3, sales: 5 },
  { host: true, hours: 1, sales: 2 }, { host: true, hours: 2, sales: 6 },
  { host: true, hours: 1, sales: 4 }, { host: true, hours: 2, sales: 6 },
])

export class HourlySales extends Stats.Glm("side-b/HourlySales", {
  version: 1,
  requires: { host: Schema.Boolean, hours: Schema.Number },
  trainOnly: { sales: Schema.Number },
  as: "expected",
  family: "poisson",
  response: $ => $.sales,
  predictors: $ => ({ staffed: Expr.ifElse($.host, 1, 0) }),
  exposure: $ => $.hours,
}) {}

export const coverage = Effect.gen(function*() {
  const totals = yield* shifts.pipe(
    Frame.groupBy($ => ({ host: $.host })),
    Frame.summarize($ => ({ hours: Agg.sum($.hours), sales: Agg.sum($.sales) })),
    Frame.collect,
  )
  const fit = yield* HourlySales.fit(shifts)
  const schedule = Frame.fromRows([1, 3, 6].flatMap(hours => [
    { host: false, hours }, { host: true, hours },
  ]))
  const plans = yield* Frame.collect(fit.predict(schedule))
  const host = fit.coefficients.staffed
  return {
    totals, plans, ratio: Math.exp(host.estimate),
    lower: Math.exp(host.confidenceInterval.lower!), upper: Math.exp(host.confidenceInterval.upper!),
  }
})

if (import.meta.main) {
  const { totals, plans, ...ratio } = await Effect.runPromise(coverage.pipe(Effect.provide(Frame.local)))
  console.table(totals)
  console.table(plans.map(row => ({ ...row, expected: row.expected.toFixed(2) })))
  console.log("Rate ratio and 95% confidence limits", ratio.ratio.toFixed(2), [ratio.lower.toFixed(2), ratio.upper.toFixed(2)])
}
