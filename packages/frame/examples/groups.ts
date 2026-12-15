import { Effect } from "effect"
import { Agg, Expr, Frame, Rows } from "@foldy/frame"

// One row per sale. A null means the register lost the member flag.
const sales = Frame.fromRows([
  { title: "Relay", member: true, units: 2 },
  { title: "Relay", member: null, units: 1 },
  { title: "Relay", member: false, units: 1 },
  { title: "Orbit", member: true, units: 2 },
])

export const byTitle = sales.pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize($ => ({
    sales: Agg.count(),
    copies: Agg.sum($.units),
    amongKnown: Agg.share($.member),
    amongAll: Expr.ratio(Agg.countWhere($.member), Agg.count()),
  })),
  Rows.orderBy($ => [$.copies.desc(), $.title.asc()]),
)

if (import.meta.main) console.table(await Effect.runPromise(Frame.collect(byTitle).pipe(Effect.provide(Frame.local))))
