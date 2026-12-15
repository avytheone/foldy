import { expect, layer } from "@effect/vitest"
import { Agg, Columns, Expr, Frame, Rows } from "@foldy/frame"
import { Effect } from "effect"

type Sample = { group: string; id?: string | number | bigint | boolean | null | undefined }
const sample = (group: string, id: Sample["id"]): Sample => ({ group, id })
const counts = (input: Frame<Sample>) => input.pipe(
  Frame.groupBy($ => ({ group: $.group })),
  Frame.summarize($ => ({ rows: Agg.count(), ids: Agg.nUnique($.id), withMissing: Agg.nUnique($.id, { includeNull: true }) })),
  Rows.orderBy($ => [$.group.asc()]),
)

layer(Frame.local)("Distinct counts", it => {
  it.effect("distinguishes types but groups signed zeros, repeated NaNs and missing values", () => Effect.gen(function*() {
    const values = [0, -0, 0n, "0", false, NaN, NaN, null, undefined]
    const input = Frame.fromRows<Sample>([
      ...values.map(value => sample("a", value)), { group: "a" }, sample("b", null), sample("b", null), sample("c", false),
    ])
    expect(yield* Frame.collect(counts(input))).toEqual([
      { group: "a", rows: 10, ids: 5, withMissing: 6 }, { group: "b", rows: 2, ids: 0, withMissing: 1 },
      { group: "c", rows: 1, ids: 1, withMissing: 1 },
    ])
  }))

  it.effect("does not count literals or null in an empty summary", () => Effect.gen(function*() {
    const input = Frame.fromRows<Sample>([])
    expect(yield* Frame.collect(counts(input))).toEqual([])
    expect(yield* Frame.collect(input.pipe(Frame.summarize($ => ({
      ids: Agg.nUnique($.id), constant: Agg.nUnique(Expr.literal(42)), missing: Agg.nUnique(Expr.literal(null), { includeNull: true }),
    }))))).toEqual([{ ids: 0, constant: 0, missing: 0 }])
  }))

  it.effect("compares equivalent fractions by value without rounding distinct ones", () => Effect.gen(function*() {
    const input = Frame.fromRows([{ n: 1, d: 3 }, { n: 2, d: 6 }, { n: 1 / 3, d: 1 }])
    const plan = input.pipe(Columns.derive($ => ({ x: $.n.div($.d) })), Frame.summarize($ => ({ count: Agg.nUnique($.x) })))
    expect(yield* Frame.collect(plan)).toEqual([{ count: 1 }])
    expect(yield* Frame.collect(plan.pipe(Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" })))).toEqual([{ count: 2 }])
  }))

  it.effect("validates options on empty input and rejects non-scalar values on read", () => Effect.gen(function*() {
    const badPlan = Frame.fromRows<Sample>([]).pipe(Frame.summarize($ => ({ ids: Agg.nUnique($.id, { includeNull: "yes" as never }) })))
    expect(yield* Effect.flip(Frame.check(badPlan))).toMatchObject({ _tag: "InvalidPlan" })
    const badData = Frame.fromRows([{ id: [1] }]).pipe(Frame.summarize($ => ({
      // @ts-expect-error Arrays are not scalar values.
      count: Agg.nUnique($.id),
    })))
    expect(yield* Effect.flip(Frame.collect(badData))).toMatchObject({ _tag: "DataViolation", rule: "non-scalar-aggregate-input" })
  }))
})
