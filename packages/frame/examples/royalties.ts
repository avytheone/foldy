import { Effect } from "effect"
import { Columns, Frame, Rows } from "@foldy/frame"

// A contract pays one seventh of the sale price. Is any fraction left after seven shares?
const invoices = Frame.fromRows([{ title: "Relay", cents: 1004 }])
const residual = (input: typeof invoices) => input.pipe(
  Columns.derive($ => ({ share: $.cents.div(7) })),
  Columns.derive($ => ({ remainder: $.cents.sub($.share.mul(7)) })),
  Rows.where($ => $.remainder.eq(0).eq(false)),
  Frame.collect,
)

const exact = invoices.pipe(Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }))
const audit = Effect.all({ binary: residual(invoices), rational: residual(exact) })
console.log(JSON.stringify(await Effect.runPromise(audit.pipe(Effect.provide(Frame.local))), null, 2))
