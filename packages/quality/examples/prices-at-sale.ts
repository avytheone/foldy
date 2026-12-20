import { Frame, Time } from "@foldy/frame"
import { Quality } from "@foldy/quality"
import { Effect } from "effect"

export interface Sale {
  readonly id: number
  readonly sku: string | null
  readonly soldAt: Time.Instant | null
}

export interface Price {
  readonly sku: string
  readonly effectiveAt: Time.Instant
  readonly cents: number
}

export interface Policy {
  readonly includeEqual: boolean
  readonly maxAgeMs: number
}

function checkedPolicy({ includeEqual, maxAgeMs }: Policy): Policy {
  if (!Number.isSafeInteger(maxAgeMs) || maxAgeMs < 0) throw new RangeError("Expected a non-negative age in milliseconds")
  return { includeEqual, maxAgeMs }
}

// This application composes existing Frame operations. The two references to prices
// must see the same version. Carry only the timestamp, keeping each quote intact.
export function atSale<SE, SR, PE, PR>(
  sales: Frame<Sale, SE, SR>, prices: Frame<Price, PE, PR>, policy: Policy,
) {
  const { includeEqual, maxAgeMs } = checkedPolicy(policy)
  const events = Frame.concat(
    sales.pipe(Frame.select($ => ({ id: $.id, sku: $.sku, at: $.soldAt, quote: Frame.literal(null) }))),
    prices.pipe(Frame.select($ => ({ id: Frame.literal(null), sku: $.sku, at: $.effectiveAt, quote: $.effectiveAt }))),
  )
  return events.pipe(
    Frame.window({
      partitionBy: $ => [$.sku],
      // At the same instant, put quotes first for <= and sales first for <.
      orderBy: $ => [$.at.asc(), includeEqual ? $.id.isNull().desc() : $.id.isNull().asc(), $.id.asc()],
      derive: ($, w) => ({ latest: w.forwardFill($.quote) }),
    }),
    Frame.requireValues("id"),
    Frame.select($ => {
      const age = $.at.sub($.latest)
      const valid = $.sku.isNotNull().and(age.gte(0)).and(age.lte(maxAgeMs))
      return { id: $.id, sku: $.sku, soldAt: $.at, effectiveAt: Frame.ifElse(valid, $.latest, null) }
    }),
    Frame.join(prices.pipe(Frame.select($ => ({
      sku: $.sku, effectiveAt: $.effectiveAt, cents: $.cents, matched: Frame.literal(true),
    }))), {
      on: ["sku", "effectiveAt"], how: "left", cardinality: "many-to-one",
    }),
  )
}

export function review<SE, SR, PE, PR>(sales: Frame<Sale, SE, SR>, prices: Frame<Price, PE, PR>, policy: Policy) {
  const settings = checkedPolicy(policy)
  return Frame.withMaterialized(prices, quotes =>
    Frame.withMaterialized(atSale(sales, quotes, settings), checked => Effect.gen(function*() {
      const profile = yield* checked.pipe(Quality.profile("matched"))
      const report = Quality.assess(profile, { columns: { matched: { required: true } } })
      const sample = yield* checked.pipe(
        Frame.select($ => ({ id: $.id, cents: $.cents, ageMs: $.soldAt.sub($.effectiveAt) })),
        Frame.preview({ rows: 10 }),
      )
      const approval = yield* Effect.result(Quality.enforce(report))
      const decision = approval._tag === "Success" ? "accepted" as const : approval.failure._tag
      return { sample, unpriced: profile.columns.matched.missing, decision }
    })),
  )
}

if (import.meta.main) {
  const sales = Frame.fromRows([
    { id: 1, sku: "R", soldAt: "2026-03-01T10:00:00Z" },
    { id: 2, sku: "R", soldAt: "2026-03-01T09:00:00Z" },
    { id: 3, sku: "R", soldAt: "2026-03-01T12:00:00Z" },
    { id: 4, sku: "R", soldAt: "2026-03-01T12:00:00.001Z" },
    { id: 5, sku: "O", soldAt: "2026-03-01T10:00:00Z" },
  ]).pipe(Frame.derive($ => ({ soldAt: Time.parseInstant($.soldAt) })))
  const prices = Frame.fromRows([
    { sku: "R", effectiveAt: "2026-03-01T08:00:00Z", cents: 0 },
    { sku: "R", effectiveAt: "2026-03-01T10:00:00Z", cents: 1200 },
    { sku: "O", effectiveAt: "2026-03-01T11:00:00Z", cents: 1800 },
  ]).pipe(Frame.derive($ => ({ effectiveAt: Time.parseInstant($.effectiveAt) })))
  const policy = { includeEqual: true, maxAgeMs: 2 * 60 * 60 * 1000 }
  const program = review(sales, prices, policy).pipe(Effect.provide(Frame.local))
  console.log(JSON.stringify(await Effect.runPromise(program), null, 2))
}
