import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Agg, Columns, Expr, Frame, Rows } from "@foldy/frame"

type Arrival = { route: string | null; id: string; scheduled: string; delay: number | null }
const journal: ReadonlyArray<Arrival> = [
  { route: "M2", id: "d", scheduled: "08:20", delay: 6 },
  { route: "T7", id: "x", scheduled: "08:15", delay: 0 },
  { route: "M2", id: "b", scheduled: "08:10", delay: null },
  { route: "M2", id: "a", scheduled: "08:00", delay: 7 },
  { route: "M2", id: "c", scheduled: "08:20", delay: 9 },
]

const withPrevious = <E, R>(arrivals: Frame<Arrival, E, R>) => arrivals.pipe(Frame.window({
  partitionBy: $ => [$.route],
  orderBy: $ => [$.scheduled.asc(), $.id.asc()],
  derive: ($, w) => ({ previous: w.lag($.id), previousDelay: w.lag($.delay), change: $.delay.sub(w.lag($.delay)) }),
}))
const latePairs = <E, R>(arrivals: Frame<Arrival, E, R>) => withPrevious(arrivals).pipe(
  Rows.where($ => $.delay.gt(5).and($.previousDelay.gt(5))),
  Rows.orderBy($ => [$.id.asc()]),
  Columns.select($ => ({ first: $.previous, second: $.id })),
)

layer(Frame.local)("Windows", it => {
  it.effect.each([journal, journal.toReversed()].map(rows => ({ rows })))("lag follows route order within a partition", ({ rows }) => Effect.gen(function*() {
    const report = withPrevious(Frame.fromRows(rows))
    const result = yield* Frame.collect(report)
    expect(result.map(row => row.id)).toEqual(rows.map(row => row.id))
    expect(result.toSorted((a, b) => a.id.localeCompare(b.id)).map(({ id, previous, previousDelay, change }) =>
      [id, previous, previousDelay, change])).toEqual([
        ["a", null, null, null], ["b", "a", 7, null], ["c", "b", null, null], ["d", "c", 9, -3], ["x", null, null, null],
      ])
  }))

  it.effect("filtering before the window changes pairs and filtering after it preserves neighbors", () => Effect.gen(function*() {
    const source = Frame.fromRows(journal)
    expect(yield* Frame.collect(latePairs(source))).toEqual([{ first: "c", second: "d" }])
    expect(yield* Frame.collect(latePairs(source.pipe(Frame.requireValues("delay"))))).toEqual([
      { first: "a", second: "c" }, { first: "c", second: "d" },
    ])
  }))

  it.effect("a partition maximum preserves all records, zero and partitions without measurements", () => Effect.gen(function*() {
    const source = Frame.fromRows<Arrival>([...journal,
    { route: null, id: "u", scheduled: "08:01", delay: null }, { route: null, id: "v", scheduled: "08:02", delay: null },
    ])
    const peaks = source.pipe(Frame.window({
      partitionBy: $ => [$.route], frame: "whole-partition",
      derive: ($, w) => {
        const peak = w.max($.delay)
        return { peak, below: peak.sub($.delay), atPeak: Expr.ifElse($.delay.eq(peak), true, false) }
      },
    }))
    const result = yield* Frame.collect(peaks)
    expect(result.map(({ id, peak, below, atPeak }) => [id, peak, below, atPeak])).toEqual([
      ["d", 9, 3, false], ["x", 0, 0, true], ["b", 9, null, false], ["a", 9, 2, false], ["c", 9, 0, true],
      ["u", null, null, false], ["v", null, null, false],
    ])
    const count = peaks.pipe(Frame.summarize($ => ({ atPeak: Agg.countWhere($.atPeak) })))
    expect(yield* Frame.collect(count)).toEqual([{ atPeak: 2 }])
  }))

  it.effect("empty keys form a single window and later windows can see earlier columns", () => Effect.gen(function*() {
    const report = withPrevious(Frame.fromRows(journal)).pipe(Frame.window({
      partitionBy: () => [], frame: "whole-partition", derive: ($, w) => ({ largestRise: w.max($.change) }),
    }), Columns.select($ => ({ id: $.id, largestRise: $.largestRise })))
    expect(yield* Frame.preview(report, { rows: 2 })).toEqual([{ id: "d", largestRise: -3 }, { id: "x", largestRise: -3 }])
    const empty = withPrevious(Frame.fromRows<Arrival>([]))
    expect(yield* Frame.collect(empty)).toEqual([])
  }))

  it.effect("a window can replace a summary column and all formulas see the previous row", () => Effect.gen(function*() {
    const counts = Frame.fromRows(journal).pipe(
      Frame.groupBy($ => ({ route: $.route })), Frame.summarize(() => ({ n: Agg.count() })),
    )
    const report = counts.pipe(Frame.window({
      partitionBy: () => [], frame: "whole-partition",
      derive: ($, w) => ({ n: Expr.ratio($.n, w.max($.n)), before: $.n }),
    }), Rows.orderBy($ => [$.route.asc()]))
    expect(yield* Frame.collect(report)).toEqual([
      { route: "M2", n: 1, before: 4 }, { route: "T7", n: 0.25, before: 1 },
    ])
  }))

  it.effect("foreign fields in a partition, order or argument fail planning before reading", () => Effect.gen(function*() {
    let foreign: Expr<number> = Expr.literal(0)
    Frame.fromRows([{ n: 1 }]).pipe(Columns.select($ => ({ n: foreign = $.n })))
    const source = Frame.fromRows([{ n: NaN }], { schema: Schema.Struct({ n: Schema.Finite }) })
    const plans: ReadonlyArray<Frame<object, Schema.SchemaError>> = [
      source.pipe(Frame.window({ partitionBy: () => [foreign], frame: "whole-partition", derive: ($, w) => ({ peak: w.max($.n) }) })),
      source.pipe(Frame.window({ partitionBy: () => [], orderBy: () => [foreign.asc()], derive: ($, w) => ({ prev: w.lag($.n) }) })),
      source.pipe(Frame.window({ partitionBy: () => [], frame: "whole-partition", derive: (_, w) => ({ peak: w.max(foreign) }) })),
    ]
    for (const plan of plans) {
      expect((yield* Effect.flip(Frame.check(plan)))._tag).toBe("InvalidPlan")
      expect((yield* Effect.flip(Frame.preview(plan, { rows: 0 })))._tag).toBe("InvalidPlan")
    }
  }))
})
