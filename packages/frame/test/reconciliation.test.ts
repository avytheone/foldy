import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Effect } from "effect"
import { compareOnce, reconcile, type Stock } from "../examples/outer-reconciliation.ts"

const left: readonly Stock[] = [{ sku: "R", units: 2 }, { sku: "D", units: 0 }, { sku: null, units: 7 }]
const right: readonly Stock[] = [{ sku: "O", units: 4 }, { sku: "R", units: 1 }, { sku: null, units: 8 }]

layer(Frame.local)("Reconciliation with left, anti and concat", it => {
  it.effect("keeps matched, left-only and right-only rows in a documented order", () => Effect.gen(function*() {
    let a = 0, b = 0
    const rows = yield* compareOnce(Frame.fromEffect(Effect.sync(() => { a++; return left })),
      Frame.fromEffect(Effect.sync(() => { b++; return right })))
    expect(rows).toEqual([
      { sku: "R", listed: 2, counted: 1 }, { sku: "D", listed: 0, counted: null },
      { sku: null, listed: 7, counted: null }, { sku: "O", listed: null, counted: 4 },
      { sku: null, listed: null, counted: 8 },
    ])
    expect([a, b]).toEqual([1, 1])
  }))

  it.effect("handles empty sides and refuses to choose a winner", () => Effect.gen(function*() {
    const empty = Frame.fromRows<Stock>([])
    expect(yield* Frame.collect(reconcile(empty, empty))).toEqual([])
    expect(yield* Frame.collect(reconcile(Frame.fromRows(left), empty)))
      .toEqual(left.map(r => ({ sku: r.sku, listed: r.units, counted: null })))
    expect(yield* Frame.collect(reconcile(empty, Frame.fromRows(right))))
      .toEqual(right.map(r => ({ sku: r.sku, listed: null, counted: r.units })))
    const duplicate = Frame.fromRows([...left, left[0]!])
    for (const query of [reconcile(duplicate, empty), reconcile(empty, duplicate)]) {
      expect(yield* Effect.flip(Frame.collect(query))).toMatchObject({ _tag: "DataViolation", rule: "duplicate-join-key" })
    }
  }))
})
