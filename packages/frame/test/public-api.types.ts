// Also compiled as a standalone consumer by pack:local. Inferred exports must
// have portable declarations, including the base class of a named filter.
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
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

const Offer = Schema.Struct({ title: Schema.String, cents: Schema.Number })
export const cents = Frame.field(Offer, "cents")
export const reviseCents = cents.over
export const fullPrice = cents.when(value => value.gte(1200))
export const markdown = fullPrice.over(value => value.sub(100))
export const tags = Frame.select(Frame.field(Offer, "title"), cents)
export const scenarios = Frame.vary({ title: "Relay", cents: 1200 }, cents.lens, [1000, 1200]).pipe(
  Frame.derive(markdown),
  tags,
)

export const Catalog = Offer.pipe(Selection.withOptics)
export const title = Catalog.optic($ => $.title)
export const named = Selection.where(Catalog, $ => $.title.eq("Relay"))
export const tagPrices = named.select(Catalog.optic("cents"))
export const page = Selection.slice(1, 3).select(title, cents)
export const readPrices = Frame.select(tagPrices)
export const markDown = Frame.update(tagPrices, p => p.sub(100))
export const revised = scenarios.pipe(markDown, readPrices)
