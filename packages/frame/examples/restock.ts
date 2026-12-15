import { Effect } from "effect"
import { Agg, Columns, Expr, Frame } from "@foldy/frame"
import { lowStock } from "./shelf.ts"

// The distributor quotes wholesale prices in cents. Refill each low title to six.
const prices = Frame.fromRows([
  { title: "Orbit", cents: 1400 },
  { title: "Relay", cents: 1200 },
])

export const order = lowStock(3).pipe(
  Frame.join(prices, { on: ["title"], how: "inner", cardinality: "many-to-one" }),
  Columns.derive($ => ({ buy: Expr.literal(6).sub($.copies) })),
  Columns.select($ => ({ title: $.title, buy: $.buy, cost: $.buy.mul($.cents) })),
)

export const bill = Frame.withMaterialized(order, lines => Effect.all({
  lines: Frame.collect(lines),
  totals: lines.pipe(
    Frame.summarize($ => ({ records: Agg.sum($.buy), cents: Agg.sum($.cost) })),
    Frame.collect,
  ),
}))

if (import.meta.main) console.log(JSON.stringify(await Effect.runPromise(bill.pipe(Effect.provide(Frame.local))), null, 2))
