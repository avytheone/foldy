import { expect, layer } from "@effect/vitest"
import { Effect } from "effect"
import { Agg, Columns, Expr, Frame, Rows } from "@foldy/frame"

const exact = Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" })
const tiny = 2 ** -54

layer(Frame.local)("Exact expressions", it => {
  it.effect("distinguishes sub-ULP increments in predicates before rounding", () => Effect.gen(function*() {
    const derived = Frame.fromRows([{ value: 1 }]).pipe(
      Columns.derive($ => ({ increased: $.value.add(tiny) })),
      Rows.where($ => $.increased.gt($.value).and($.increased.toFloat64().eq($.value))),
      Columns.select($ => ({
        kept: $.increased.sub($.value).toFloat64(),
        discarded: $.increased.toFloat64().sub($.value).toFloat64(),
        addedAgain: $.increased.toFloat64().add(tiny).sub($.value).toFloat64(),
      })),
    )
    expect(yield* Frame.collect(derived.pipe(exact))).toEqual([{ kept: tiny, discarded: 0, addedAgain: tiny }])
    expect(yield* Frame.collect(derived)).toEqual([])
  }))

  it.effect("compares fractions by value and preserves the selected branch exactly", () => Effect.gen(function*() {
    const report = Frame.fromRows([{ task: 3n, label: "A", enabled: true }]).pipe(Columns.select($ => {
      const third = Expr.literal(1).div(3)
      const twoSixths = Expr.ratio(Expr.literal(2), 6)
      const selected = Expr.ifElse(third.eq(twoSixths), third, Expr.literal(1).div(0))
      return {
        scaled: selected.mul(3).toFloat64(),
        ordered: third.gt(1 / 3).and(third.lte(twoSixths)).and(third.lt(Infinity)).and(third.gte(-Infinity)),
        task: $.task,
        eligible: $.task.gt(2n).and($.label.lt("B")).and($.enabled.eq(true)),
      }
    }), exact)
    expect(yield* Frame.collect(report)).toEqual([{ scaled: 1, ordered: true, task: 3n, eligible: true }])
  }))

  it.effect("ratio distinguishes zero, missing data and a positive subnormal-scale divisor", () => Effect.gen(function*() {
    const source = Frame.fromRows([{ value: null }, { value: 0 }, { value: Number.MIN_VALUE }])
    const report = source.pipe(Columns.select($ => {
      const half = $.value.div(2)
      return { missing: half.isNull(), positive: half.gt(0), rounded: half.toFloat64(), ratio: Expr.ratio($.value, half).toFloat64() }
    }), exact)
    expect(yield* Frame.collect(report)).toEqual([
      { missing: true, positive: null, rounded: null, ratio: null },
      { missing: false, positive: false, rounded: 0, ratio: null },
      { missing: false, positive: true, rounded: 0, ratio: 2 },
    ])
    const division = source.pipe(Columns.select($ => ({ quotient: Expr.literal(1).div($.value) })), exact)
    expect(yield* Effect.flip(Frame.collect(division))).toMatchObject({ _tag: "DataViolation", rule: "division-by-zero" })
    const infinite = Frame.fromRows([{ value: Infinity }]).pipe(Columns.select($ => ({ value: $.value.add(1) })), exact)
    expect(yield* Effect.flip(Frame.collect(infinite))).toMatchObject({ _tag: "DataViolation" })
  }))

  it.effect("groups by exact fractions and combines aggregates before rounding", () => Effect.gen(function*() {
    const report = Frame.fromRows([{ n: 1, d: 3 }, { n: 2, d: 6 }, { n: 1 / 3, d: 1 }]).pipe(
      Frame.groupBy($ => ({ key: $.n.div($.d) })),
      Frame.summarize(() => {
        const count = Agg.count()
        const adjusted = count.add(tiny)
        return { count, raised: adjusted.gt(count), delta: adjusted.toFloat64().sub(count) }
      }),
      Rows.orderBy($ => [$.key.asc()]),
      Columns.select($ => ({ key: $.key.toFloat64(), count: $.count, raised: $.raised, delta: $.delta })),
      exact,
    )
    expect(yield* Frame.collect(report)).toEqual([
      { key: 1 / 3, count: 1, raised: true, delta: 0 },
      { key: 1 / 3, count: 2, raised: true, delta: 0 },
    ])
  }))

  it.effect("distinguishes keys that round alike in windows and ordering", () => Effect.gen(function*() {
    const report = Frame.fromRows([
      { id: "later", gap: tiny * 2, n: 2, d: 6 },
      { id: "other", gap: 0, n: 1 / 3, d: 1 },
      { id: "earlier", gap: tiny, n: 1, d: 3 },
    ]).pipe(
      Columns.derive($ => ({ rank: $.gap.add(1) })),
      Frame.window({
        partitionBy: $ => [$.n.div($.d)],
        orderBy: $ => [$.rank.asc()],
        derive: ($, w) => ({ previous: w.lag($.id), change: $.rank.sub(w.lag($.rank)).toFloat64() }),
      }),
      Frame.window({
        partitionBy: $ => [$.n.div($.d)], frame: "whole-partition",
        derive: ($, w) => ({ peak: w.max($.rank).eq($.rank) }),
      }),
      Rows.orderBy($ => [$.rank.desc()]),
      Columns.select($ => ({ id: $.id, previous: $.previous, change: $.change, peak: $.peak })),
      exact,
    )
    expect(yield* Frame.collect(report)).toEqual([
      { id: "later", previous: "earlier", change: tiny, peak: true },
      { id: "earlier", previous: null, change: null, peak: false },
      { id: "other", previous: null, change: null, peak: true },
    ])
  }))

  it.effect("compares exact fractions to bigint during sorting without rounding", () => Effect.gen(function*() {
    const report = Frame.fromRows([
      { id: "above", integer: 2n },
      { id: "between", integer: null },
      { id: "below", integer: 1n },
    ]).pipe(
      Columns.derive($ => ({ rank: Expr.ifElse($.integer.isNull(), Expr.literal(1).add(tiny), $.integer) })),
      Rows.orderBy($ => [$.rank.asc()]),
      Columns.select($ => ({ id: $.id })),
      exact,
    )
    expect(yield* Frame.collect(report)).toEqual([{ id: "below" }, { id: "between" }, { id: "above" }])
  }))
})
