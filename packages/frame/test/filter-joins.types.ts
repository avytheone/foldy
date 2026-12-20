import { Frame } from "@foldy/frame"
import { Context, type Effect } from "effect"
import { expectTypeOf } from "vitest"

class Sales extends Context.Service<Sales, string>()("join/sales") {}
class Prices extends Context.Service<Prices, string>()("join/prices") {}
declare const meta: unique symbol
interface Order {
  readonly [meta]: boolean
  readonly id: number
  readonly item?: string | null
  readonly region: string
}
interface Price { id: string; item: string; region: string; cents: number }

export function filterJoinContract(
  left: Frame<Order, "no-sales", Sales>, right: Frame<Price, "no-prices", Prices>,
  how: "semi" | "anti", cardinality: Frame.JoinCardinality,
) {
  type F = Frame<Order, "no-sales" | "no-prices", Sales | Prices>
  const semi = left.pipe(Frame.join(right, { on: ["item", "region"], how: "semi", cardinality }))
  const anti = Frame.join(left, right, { on: ["item"], how: "anti", cardinality })
  expectTypeOf(semi).toEqualTypeOf<F>()
  expectTypeOf(anti).toEqualTypeOf<F>()
  const policy = { on: ["item"], how, cardinality } as const
  expectTypeOf(left.pipe(Frame.join(right, policy))).toEqualTypeOf<F>()
  expectTypeOf(Frame.join(left, right, policy)).toEqualTypeOf<F>()
  expectTypeOf(Frame.collect(anti)).toEqualTypeOf<Effect.Effect<ReadonlyArray<Order>,
    "no-sales" | "no-prices" | Frame.Failure, Sales | Prices | Frame.Executor>>()
  expectTypeOf(Frame.check(semi)).toEqualTypeOf<Effect.Effect<void, Frame.Failure, Frame.Executor>>()
  // @ts-expect-error A matching price cannot introduce its payload into a sale.
  semi.pipe(Frame.select($ => ({ price: $.cents })))
  // @ts-expect-error An anti join also retains only the original row.
  anti.pipe(Frame.select($ => ({ price: $.cents })))
  // @ts-expect-error Direct calls require shared keys.
  Frame.join(left, right, { on: ["cents"], how: "semi", cardinality })
  // @ts-expect-error The pipe form checks each name on the left.
  left.pipe(Frame.join(right, { on: ["item", "cents"], how: "anti", cardinality }))
  // @ts-expect-error No empty keys.
  Frame.join(right, { on: [], how: "semi", cardinality })
  // @ts-expect-error The same explicit cardinality is required for every join mode.
  Frame.join(left, right, { on: ["item"], how: "anti" })
  // @ts-expect-error No implicit policy for duplicates.
  Frame.join(right, { on: ["item"], how: "semi", cardinality: "deduplicate" })
}
