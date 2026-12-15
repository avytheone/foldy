import { expect, layer } from "@effect/vitest"
import { Effect, Schema, Stream } from "effect"
import { Agg, Columns, Expr, Frame, Rows } from "@foldy/frame"

layer(Frame.local)("Membership and null replacement", it => {
  it.effect("isIn captures the list, preserves types and propagates null through negation", () => Effect.gen(function*() {
    const candidates: Array<number | string> = [1, "1", -0]
    const source = Frame.fromRows<{ value: number | bigint | string | null }>([
      { value: 1 }, { value: 1n }, { value: "1" }, { value: 0 }, { value: NaN }, { value: null },
    ])
    const marked = source.pipe(Columns.derive($ => ({ allowed: $.value.isIn(candidates), empty: $.value.isIn([]) })))
    candidates.splice(0, candidates.length, 2)

    expect(yield* Frame.collect(marked)).toEqual([
      { value: 1, allowed: true, empty: false },
      { value: 1n, allowed: false, empty: false },
      { value: "1", allowed: true, empty: false },
      { value: 0, allowed: true, empty: false },
      { value: NaN, allowed: false, empty: false },
      { value: null, allowed: null, empty: null },
    ])
    const denied = marked.pipe(Rows.where($ => $.allowed.eq(false)), Columns.select($ => ({ value: $.value })))
    expect(yield* Frame.collect(denied)).toEqual([{ value: 1n }, { value: NaN }])
  }))

  it.effect("invalid candidates yield InvalidPlan before reading a stream", () => Effect.gen(function*() {
    let reads = 0
    const source = Frame.fromStream(Stream.fromEffect(Effect.sync(() => ({ value: ++reads }))), {
      schema: Schema.Struct({ value: Schema.Number }),
    })
    for (const values of [[1, null], [NaN], [Infinity], [-Infinity], {}, [undefined]]) {
      const report = source.pipe(Columns.select($ => ({ member: $.value.isIn(values as readonly number[]) })))
      expect(yield* Effect.flip(Frame.check(report))).toMatchObject({ _tag: "InvalidPlan" })
      expect(yield* Effect.flip(Frame.collect(report))).toMatchObject({ _tag: "InvalidPlan" })
    }
    expect(reads).toBe(0)
  }))

  it.effect("fillNull keeps zero, false, empty strings and NaN and reads the fallback for null", () => Effect.gen(function*() {
    const report = Frame.fromRows([
      { value: 0, alternate: 3, enabled: false, label: "" },
      { value: NaN, alternate: 3, enabled: true, label: "M2" },
      { value: null, alternate: 3, enabled: null, label: null },
      { value: null, alternate: null, enabled: null, label: null },
    ]).pipe(Columns.select($ => ({
      value: $.value.fillNull($.alternate),
      enabled: $.enabled.fillNull(true),
      label: $.label.fillNull("unknown"),
    })))
    expect(yield* Frame.collect(report)).toEqual([
      { value: 0, enabled: false, label: "" },
      { value: NaN, enabled: true, label: "M2" },
      { value: 3, enabled: true, label: "unknown" },
      { value: null, enabled: true, label: "unknown" },
    ])
  }))

  it.effect("fillNull evaluates the fallback lazily but validates its scope eagerly", () => Effect.gen(function*() {
    const source = Frame.fromRows([{ value: 0, divisor: 0 }, { value: null, divisor: 0 }])
    const report = source.pipe(Columns.select($ => ({ value: $.value.fillNull(Expr.literal(1).div($.divisor)) })))
    expect(yield* Frame.preview(report, { rows: 1 })).toEqual([{ value: 0 }])
    expect(yield* Effect.flip(Frame.collect(report))).toMatchObject({ _tag: "DataViolation", rule: "division-by-zero" })

    let foreign = Expr.literal<number>(0)
    Frame.fromRows([{ value: 1 }]).pipe(Columns.select($ => ({ value: foreign = $.value })))
    const stale = source.pipe(Columns.select($ => ({ value: $.divisor.fillNull(foreign) })))
    const empty = source.pipe(Columns.select(() => ({ member: foreign.isIn([]) })))
    expect(yield* Effect.flip(Frame.check(stale))).toMatchObject({ _tag: "InvalidPlan" })
    expect(yield* Effect.flip(Frame.check(empty))).toMatchObject({ _tag: "InvalidPlan" })
  }))

  it.effect("fillNull preserves exact values and isIn only matches the rounded value after explicit rounding", () => Effect.gen(function*() {
    const report = Frame.fromRows([{ one: 1, value: null }]).pipe(
      Columns.select($ => {
        const raised = $.one.add(2 ** -54).fillNull(0)
        const substituted = $.value.fillNull(raised)
        return {
          exact: raised.isIn([1]),
          substituted: substituted.isIn([1]),
          rounded: substituted.toFloat64().isIn([1]),
          representable: $.one.div(3).mul(3).isIn([1]),
        }
      }),
      Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
    )
    expect(yield* Frame.collect(report)).toEqual([
      { exact: false, substituted: false, rounded: true, representable: true },
    ])
  }))

  it.effect("isIn and fillNull accept aggregates in a group expression", () => Effect.gen(function*() {
    const report = Frame.fromRows([{ group: "a", value: 1 }, { group: "a", value: 2 }, { group: "b", value: null }]).pipe(
      Frame.groupBy($ => ({ group: $.group })),
      Frame.summarize($ => {
        const total = Agg.sum($.value)
        return { total: total.fillNull(0), member: total.isIn([3]), filledMember: total.fillNull(0).isIn([0, 3]) }
      }),
      Rows.orderBy($ => [$.group.asc()]),
    )
    expect(yield* Frame.collect(report)).toEqual([
      { group: "a", total: 3, member: true, filledMember: true },
      { group: "b", total: 0, member: null, filledMember: true },
    ])
  }))
})
