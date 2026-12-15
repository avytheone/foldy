import { expect, layer } from "@effect/vitest"
import { Context, Effect, Option, Schema } from "effect"
import { Agg, type Expr, Frame, Rows, Series } from "@foldy/frame"

const rank = { method: "nearestRank", empty: "null" } as const
const linear = { method: "linear", empty: "null" } as const

layer(Frame.local)("Single-column quantile", it => {
  it.effect("selects the same nearest rank at every rounded CDF boundary", () => Effect.gen(function*() {
    const values = Array.from({ length: 25 }, (_, i) => i + 1)
    const series = Series.fromValues(values)
    for (const x of values) expect(yield* Series.quantile(series, x / values.length, rank)).toBe(x)
    expect(yield* Series.quantile(series, 0.28 + Number.EPSILON, rank)).toBe(8)
  }))

  it.effect("rank selects a measurement while linear interpolation yields an intermediate value", () => Effect.gen(function*() {
    const intervals = Object.freeze([10, null, 20, 2, 4])
    const series = Series.fromValues(intervals)
    expect(yield* Series.quantile(series, 0.9, rank)).toBe(20)
    expect(yield* Series.quantile(series, 0.9, linear)).toBeCloseTo(17, 12)
    for (const method of [rank, linear]) {
      expect(yield* Series.quantile(series, 0, method)).toBe(2)
      expect(yield* Series.quantile(series, 1, method)).toBe(20)
      expect(yield* Series.quantile(Series.fromValues([null, 0, null]), 0.5, method)).toBe(0)
      for (const empty of [[], [null, null]]) expect(yield* Series.quantile(Series.fromValues(empty), 0.5, method)).toBeNull()
    }
  }))

  it.effect("accepts a filtered expression and matches the quantile from a summary", () => Effect.gen(function*() {
    const source = Frame.fromRows([{ use: true, n: 2 }, { use: false, n: 99 }, { use: true, n: 8 }]).pipe(Rows.where($ => $.use))
    const column = Frame.series(source, $ => $.n.mul(3))
    const read = column.pipe(s => Series.quantile(s, 0.5, linear))
    expect(yield* read).toBe(15)
    expect(yield* Frame.collect(source.pipe(Frame.summarize($ => ({ p: Agg.quantile($.n.mul(3), 0.5, linear) })))))
      .toEqual([{ p: yield* read }])
  }))

  it.effect("checks options and expression bindings before decoding input", () => Effect.gen(function*() {
    const broken = Frame.fromRows([{ n: NaN }], { schema: Schema.Struct({ n: Schema.Finite }) })
    const column = Frame.series(broken, $ => $.n)
    for (const p of [-0.1, 1.1, Infinity, NaN]) expect((yield* Effect.flip(Series.quantile(column, p, rank)))._tag).toBe("InvalidPlan")
    for (const bad of [{ ...rank, method: "other" }, { ...rank, empty: "zero" }]) {
      expect((yield* Effect.flip(Series.quantile(column, 0.5, bad as typeof rank)))._tag).toBe("InvalidPlan")
    }
    let foreign!: Expr<number>
    Frame.series(Frame.fromRows([{ n: 3 }]), $ => foreign = $.n)
    expect((yield* Effect.flip(Series.quantile(Frame.series(broken, () => foreign), 0.5, rank)))._tag).toBe("InvalidPlan")
    expect(yield* Effect.flip(Series.quantile(column, 0.5, rank))).toBeInstanceOf(Schema.SchemaError)
  }))

  it.effect("preserves the rules for NaN, infinities and large finite numbers", () => Effect.gen(function*() {
    const extremes = Series.fromValues([-Infinity, Infinity])
    expect(yield* Series.quantile(extremes, 0.5, rank)).toBe(-Infinity)
    expect(yield* Series.quantile(extremes, 1, linear)).toBe(Infinity)
    expect((yield* Effect.flip(Series.quantile(extremes, 0.5, linear)))._tag).toBe("DataViolation")
    for (const p of [0, 0.5, 1]) {
      expect((yield* Effect.flip(Series.quantile(Series.fromValues([0, NaN]), p, rank)))._tag).toBe("DataViolation")
    }
    expect(yield* Series.quantile(Series.fromValues([-Number.MAX_VALUE, Number.MAX_VALUE]), 0.5, linear)).toBe(0)
  }))

  it.effect("builds lazily and uses the supplied decoding service on each run", () => Effect.gen(function*() {
    class Scale extends Context.Service<Scale, number>()("test/series/Scale") { }
    let reads = 0
    const value = Schema.Number.pipe(Schema.middlewareDecoding(decode => Effect.gen(function*() {
      const number = yield* decode
      const factor = yield* Scale
      reads++
      return Option.map(number, n => n * factor)
    })))
    const input = Frame.fromRows([{ n: 2 }, { n: 4 }], { schema: Schema.Struct({ n: value }) })
    const read = Series.quantile(Frame.series(input, $ => $.n), 0.5, linear)
    expect(reads).toBe(0)
    expect(yield* read.pipe(Effect.provideService(Scale, 1))).toBe(3)
    expect(yield* read.pipe(Effect.provideService(Scale, 10))).toBe(30)
    expect(reads).toBe(4)
  }))
})
