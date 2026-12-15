import { expect, layer } from "@effect/vitest"
import { Effect } from "effect"
import { Columns, Expr, Frame } from "@foldy/frame"

layer(Frame.local)("Evaluating windows", it => {
  it.effect("a repeated record occupies two positions and null sorts last on each key", () => Effect.gen(function*() {
    type Row = { readonly id: string; readonly day: number | null; readonly priority: number | null }
    const repeated = Object.freeze({ id: "repeat", day: 1, priority: 2 })
    const rows: ReadonlyArray<Row> = [
      { id: "no-day", day: null, priority: 9 }, repeated,
      { id: "no-priority", day: 1, priority: null }, { id: "high", day: 1, priority: 3 }, repeated,
      { id: "first", day: 0, priority: null },
    ]
    const plan = Frame.fromRows(rows).pipe(Frame.window({
      partitionBy: () => [],
      orderBy: $ => [$.day.asc(), $.priority.desc()],
      derive: ($, w) => ({ previous: w.lag($.id) }),
    }))
    const read = Frame.collect(plan)
    const expected = [
      ["no-day", "no-priority"], ["repeat", "high"], ["no-priority", "repeat"],
      ["high", "first"], ["repeat", "repeat"], ["first", null],
    ]
    for (const result of [yield* read, yield* read]) {
      expect(result.map(({ id, previous }) => [id, previous])).toEqual(expected)
    }
  }))

  it.effect.each([
    [{ group: 0, n: NaN }],
    [{ group: 0, n: 1 }, { group: 0, n: NaN }],
  ].map(rows => ({ rows })))("NaN is invalid for keys and maxima even in a single-row partition", ({ rows }) => Effect.gen(function*() {
    const source = Frame.fromRows(rows)
    const lag = source.pipe(Frame.window({
      partitionBy: $ => [$.group], orderBy: $ => [$.n.desc()],
      derive: ($, w) => ({ value: w.lag($.n) }),
    }))
    const max = source.pipe(Frame.window({
      partitionBy: $ => [$.group], frame: "whole-partition",
      derive: ($, w) => ({ value: w.max($.n) }),
    }))
    expect(yield* Effect.flip(Frame.collect(lag))).toMatchObject({ _tag: "DataViolation", rule: "unordered-sort-key" })
    expect(yield* Effect.flip(Frame.collect(max))).toMatchObject({ _tag: "DataViolation", rule: "unordered-aggregate-input" })
  }))

  it.effect("preview computes columns of emitted rows and skips an unused maximum", () => Effect.gen(function*() {
    const source = Frame.fromRows([{ n: 2, ignored: NaN }, { n: 0, ignored: NaN }])
    const lag = source.pipe(Frame.window({
      partitionBy: () => [], orderBy: $ => [$.n.asc()],
      derive: ($, w) => ({ value: w.lag($.n), quotient: Expr.literal(8).div($.n) }),
    }))
    const max = source.pipe(Frame.window({
      partitionBy: () => [], frame: "whole-partition",
      derive: ($, w) => {
        w.max($.ignored)
        return { value: w.max($.n), quotient: Expr.literal(8).div($.n) }
      },
    }))
    expect(yield* Frame.preview(lag, { rows: 1 })).toEqual([{ n: 2, ignored: NaN, value: 0, quotient: 4 }])
    expect(yield* Frame.preview(max, { rows: 1 })).toEqual([{ n: 2, ignored: NaN, value: 2, quotient: 4 }])
    for (const plan of [lag, max]) {
      expect(yield* Effect.flip(Frame.collect(plan))).toMatchObject({ _tag: "DataViolation", rule: "division-by-zero" })
    }
  }))

  it.effect("check rejects a window from a sibling branch even on empty input", () => Effect.gen(function*() {
    const source = Frame.fromRows<{ n: number }>([])
    let previous: Expr<number | null> = Expr.literal(null)
    const first = source.pipe(Frame.window({
      partitionBy: () => [], orderBy: $ => [$.n.asc()],
      derive: ($, w) => ({ previous: previous = w.lag($.n) }),
    }))
    const second = source.pipe(Frame.window({
      partitionBy: () => [], orderBy: $ => [$.n.asc()],
      derive: $ => ({ previous: Expr.ifElse($.n.gt(0), null, previous) }),
    }))
    yield* Frame.check(first)
    expect((yield* Effect.flip(Frame.check(second)))._tag).toBe("InvalidPlan")
  }))

  it.effect("check rejects nested windows and foreign fields in operands even on empty input", () => Effect.gen(function*() {
    const source = Frame.fromRows<{ n: number }>([])
    let foreign: Expr<number> = Expr.literal(0)
    Frame.fromRows<{ n: number }>([]).pipe(Columns.select($ => ({ n: foreign = $.n })))
    const nested = source.pipe(Frame.window({
      partitionBy: () => [], orderBy: $ => [$.n.asc()],
      derive: ($, w) => ({ value: w.lag(w.lag($.n)) }),
    }))
    const foreignOperand = source.pipe(Frame.window({
      partitionBy: () => [], frame: "whole-partition",
      derive: (_, w) => ({ value: w.max(foreign) }),
    }))
    for (const plan of [nested, foreignOperand]) {
      expect((yield* Effect.flip(Frame.check(plan)))._tag).toBe("InvalidPlan")
    }
  }))
})
