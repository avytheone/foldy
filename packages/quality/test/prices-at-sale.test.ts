import { expect, layer } from "@effect/vitest"
import { Frame, type Time } from "@foldy/frame"
import { Effect } from "effect"
import { expectTypeOf } from "vitest"
import { atSale, review, type Price, type Sale } from "../examples/prices-at-sale.ts"

const ms = (value: number) => value as Time.Instant
const policy = { includeEqual: true, maxAgeMs: 100 }
const prices: Price[] = [
  { sku: "A", effectiveAt: ms(200), cents: 1000 }, { sku: "B", effectiveAt: ms(201), cents: 12 },
  { sku: "A", effectiveAt: ms(100), cents: 0 },
]
const sales: Sale[] = [
  { id: 2, sku: "A", soldAt: ms(200) }, { id: 1, sku: "A", soldAt: ms(120) },
  { id: 3, sku: "A", soldAt: ms(300) }, { id: 4, sku: "A", soldAt: ms(301) },
  { id: 5, sku: "B", soldAt: ms(200) }, { id: 6, sku: null, soldAt: ms(200) },
  { id: 7, sku: "A", soldAt: null }, { id: 8, sku: "A", soldAt: ms(200) },
]

layer(Frame.local)("Price at sale time", it => {
  it.effect("uses only the latest eligible observation of the same SKU, preserving sale order", () => Effect.gen(function*() {
    const plan = atSale(Frame.fromRows(sales), Frame.fromRows(prices), policy)
    type Row = Frame.Row<typeof plan>
    expectTypeOf<Row["id"]>().toEqualTypeOf<number>()
    expectTypeOf<Row["cents"]>().toEqualTypeOf<number | null>()
    expectTypeOf<Row["effectiveAt"]>().toEqualTypeOf<Time.Instant | null>()
    const rows = yield* Frame.collect(plan)
    expect(rows.map(r => r.id)).toEqual(sales.map(r => r.id))
    expect(rows.map(r => r.cents)).toEqual([1000, 0, 1000, null, null, null, null, 1000])
    expect(rows.map(r => r.effectiveAt)).toEqual([200, 100, 200, null, null, null, null, 200])
    const future = [...prices, { sku: "A", effectiveAt: ms(302), cents: 75 }]
    expect(yield* Frame.collect(atSale(Frame.fromRows(sales), Frame.fromRows(future), policy))).toEqual(rows)
  }))

  it.effect("can exclude equal timestamps and enforces the inclusive age bound", () => Effect.gen(function*() {
    const read = (includeEqual: boolean, maxAgeMs: number) =>
      Frame.collect(atSale(Frame.fromRows(sales), Frame.fromRows(prices), { includeEqual, maxAgeMs }))
    expect((yield* read(false, 100)).map(r => r.cents)).toEqual([0, 0, 1000, null, null, null, null, 0])
    expect((yield* read(false, 99))[0]!.cents).toBeNull()
    expect((yield* read(true, 0)).map(r => r.cents)).toEqual([1000, null, null, null, null, null, null, 1000])
    for (const age of [-1, 1.1, Infinity, NaN, 2 ** 53]) expect(() => read(true, age)).toThrow(RangeError)
  }))

  it.effect("distinguishes ambiguous prices, missing pairs and an acceptable set of sales", () => Effect.gen(function*() {
    const input = Frame.fromRows(sales)
    const ambiguous = Frame.fromRows([...prices, { ...prices[0]!, cents: 1200 }])
    expect(yield* Effect.flip(review(input, ambiguous, policy))).toMatchObject({
      _tag: "DataViolation", rule: "duplicate-join-key",
    })
    let a = 0, b = 0
    const result = yield* review(Frame.fromEffect(Effect.sync(() => { a++; return sales })),
      Frame.fromEffect(Effect.sync(() => { b++; return prices })), policy)
    expect(result.decision).toBe("QualityRejected")
    expect(result.unpriced).toBe(4)
    expect([a, b]).toEqual([1, 1])
    const ok = yield* review(input.pipe(Frame.limit(3)), Frame.fromRows(prices), policy)
    expect(ok.decision).toBe("accepted")
    expect(ok.unpriced).toBe(0)
    expect((yield* review(input, Frame.fromRows<Price>([]), policy)).unpriced).toBe(sales.length)
    expect((yield* review(Frame.fromRows<Sale>([]), Frame.fromRows(prices), policy)).sample).toEqual([])
  }))
})
