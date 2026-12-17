// Also compiled as a standalone consumer by pack:local. Inferred exports must
// have portable declarations, including the base class of a named filter.
import { Frame } from "@foldy/frame"
import { Schema } from "effect"

export { Frame }
export const table: typeof Frame = Frame

export class Paid extends Frame.Filter("shop/Paid", {
  requires: { units: Schema.Number },
  where: $ => $.units.gt(0),
}) {}

const sales = Frame.fromRows([{ title: "Relay", units: 2, cents: 1200 }]).pipe(
  Frame.where(Paid),
  Frame.derive($ => ({ revenue: $.units.mul($.cents) })),
)

export const byTitle = Frame.groupBy(sales, $ => ({ title: $.title }))
export const count = Frame.count()
export const totals = Frame.summarize(($: Frame.Fields<Frame.Row<typeof sales>>) => ({
  receipts: count,
  revenue: Frame.sum($.revenue),
}))
export const report = byTitle.pipe(
  totals,
  Frame.orderBy($ => [$.revenue.desc()]),
)
export const plan = Frame.explain(report)
export const rows = Frame.collect(report)
export const amounts = Frame.series(sales, $ => $.revenue)
export const median = amounts.pipe(Frame.quantile(0.5, { method: "linear", empty: "null" }))
