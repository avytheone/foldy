import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Agg, Columns, Expr, Frame, Rows } from "@foldy/frame"

type Arrival = { readonly route: string | null; readonly delay: number | null }
const journal: ReadonlyArray<Arrival> = [
  { route: "M2", delay: 7 }, { route: "M2", delay: null }, { route: "M2", delay: 9 },
  { route: "M2", delay: 6 }, { route: "T7", delay: 0 }, { route: null, delay: null }, { route: null, delay: null },
]
const coverage = <E, R>(input: Frame<Arrival, E, R>) => input.pipe(
  Frame.groupBy($ => ({ line: $.route })),
  Frame.summarize($ => {
    const measured = Agg.countWhere($.delay.isNotNull())
    return { arrivals: Agg.count(), worst: Agg.max($.delay), measured, coverage: Expr.ratio(measured, Agg.count()) }
  }),
)

layer(Frame.local)("Summaries", it => {
  it.effect.each([journal, journal.toReversed()].map(rows => ({ rows })))("computes the same keys, maxima and observed shares in any input order", ({ rows }) => Effect.gen(function*() {
    const report = coverage(Frame.fromRows(rows)).pipe(Rows.orderBy($ => [$.line.asc()]))
    expect(yield* Frame.collect(report)).toEqual([
      { line: "M2", arrivals: 4, worst: 9, measured: 3, coverage: 0.75 },
      { line: "T7", arrivals: 1, worst: 0, measured: 1, coverage: 1 },
      { line: null, arrivals: 2, worst: null, measured: 0, coverage: 0 },
    ])
    const subtotal = report.pipe(Rows.where($ => $.measured.gt(0)), Frame.summarize($ => ({ total: Agg.sum($.arrivals) })))
    expect(yield* Frame.collect(subtotal)).toEqual([{ total: 5 }])
  }))

  it.effect("counts zero after limit(0) and emits nothing when the limit follows a summary", () => Effect.gen(function*() {
    const empty = Frame.fromRows(journal).pipe(Frame.limit(0))
    const total = empty.pipe(Frame.summarize($ => ({ n: Agg.count(), sum: Agg.sum($.delay) })))
    expect(yield* Frame.collect(total)).toEqual([{ n: 0, sum: null }])
    expect(yield* Frame.collect(total.pipe(Frame.limit(0)))).toEqual([])
    expect(yield* Frame.collect(coverage(empty), { maxRows: 0 })).toEqual([])
    expect((yield* Effect.flip(Frame.collect(total, { maxRows: 0 })))._tag).toBe("OutputLimitExceeded")
  }))

  it.effect("reuses grouping and exposes original fields to summarize", () => Effect.gen(function*() {
    const groups = Frame.fromRows(journal).pipe(Frame.groupBy($ => ({ measured: $.delay.isNotNull() })))
    const counts = groups.pipe(Frame.summarize(() => ({ n: Agg.count() })), Rows.orderBy($ => [$.measured.asc()]))
    const peaks = groups.pipe(Frame.summarize($ => ({ peak: Agg.max($.delay) })), Rows.orderBy($ => [$.measured.asc()]))
    const read = Frame.collect(counts)
    expect(yield* read).toEqual([{ measured: false, n: 3 }, { measured: true, n: 4 }])
    expect(yield* Frame.collect(peaks)).toEqual([{ measured: false, peak: null }, { measured: true, peak: 9 }])
    expect(yield* read).toEqual([{ measured: false, n: 3 }, { measured: true, n: 4 }])
  }))

  it.effect("compares composite keys by value without string concatenation or reference equality", () => Effect.gen(function*() {
    const rows = Frame.fromRows([
      { id: 1n, place: { a: "b|c", b: "d" } }, { id: 1n, place: { a: "b", b: "c|d" } },
      { id: 1n, place: { b: "d", a: "b|c" } }, { id: 2n, place: { a: "b|c", b: "d" } },
    ])
    const report = rows.pipe(
      Frame.groupBy($ => ({ id: $.id, place: $.place })), Frame.summarize(() => ({ count: Agg.count() })),
      Rows.orderBy($ => [$.id.asc(), $.place.a.asc()]),
    )
    expect(yield* Frame.collect(report)).toEqual([
      { id: 1n, place: { a: "b", b: "c|d" }, count: 1 }, { id: 1n, place: { a: "b|c", b: "d" }, count: 2 },
      { id: 2n, place: { a: "b|c", b: "d" }, count: 1 },
    ])
  }))

  it.effect("limits arrivals before aggregation and routes after aggregation", () => Effect.gen(function*() {
    const ranked = Frame.fromRows(journal).pipe(Rows.orderBy($ => [$.delay.desc()]))
    const topArrivals = coverage(ranked.pipe(Frame.limit(2)))
    expect(yield* Frame.collect(topArrivals)).toEqual([
      { line: "M2", arrivals: 2, worst: 9, measured: 2, coverage: 1 },
    ])
    const topRoutes = coverage(ranked).pipe(Rows.orderBy($ => [$.arrivals.desc()]), Frame.limit(2))
    expect((yield* Frame.collect(topRoutes)).map(row => row.line)).toEqual(["M2", null])
  }))

  it.effect("captures key and measure lists when building the summary", () => Effect.gen(function*() {
    const keys = { route: Expr.literal<string>("shared") }
    const measures = { n: Agg.count() }
    const report = Frame.fromRows(journal).pipe(Frame.groupBy(() => keys), Frame.summarize(() => measures))
    keys.route = Expr.literal("new")
    measures.n = Agg.countWhere(Expr.literal(false))
    expect(yield* Frame.collect(report)).toEqual([{ route: "shared", n: 7 }])
  }))

  it.effect("replaces a same-named key in the result without merging groups", () => Effect.gen(function*() {
    const report = Frame.fromRows(journal).pipe(
      Frame.groupBy($ => ({ route: $.route })),
      Frame.summarize(() => ({ route: Agg.count() })),
      Rows.orderBy($ => [$.route.asc()]),
    )
    expect(yield* Frame.collect(report)).toEqual([{ route: 1 }, { route: 2 }, { route: 4 }])
  }))

  it.effect("rejects foreign fields in aggregates and keys with InvalidPlan before reading", () => Effect.gen(function*() {
    let foreign: Expr<number> = Expr.literal(0)
    Frame.fromRows([{ n: 1 }]).pipe(Columns.select($ => ({ n: foreign = $.n })))
    const source = Frame.fromRows([{ n: NaN }], { schema: Schema.Struct({ n: Schema.Finite }) })
    const badKey = source.pipe(Frame.groupBy(() => ({ n: foreign })), Frame.summarize(() => ({ count: Agg.count() })))
    const badValue = source.pipe(Frame.summarize(() => ({ sum: Agg.sum(foreign) })))
    for (const plan of [badKey, badValue] as const) {
      expect((yield* Effect.flip(Frame.check(plan)))._tag).toBe("InvalidPlan")
      expect((yield* Effect.flip(Frame.preview<object, Schema.SchemaError, never>(plan, { rows: 0 })))._tag).toBe("InvalidPlan")
    }
  }))
})
