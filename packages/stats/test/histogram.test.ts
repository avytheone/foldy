import { expect, layer } from "@effect/vitest"
import { Agg, Columns, type Expr, Frame, Rows } from "@foldy/frame"
import { Effect, Schema, Stream } from "effect"
import { expectTypeOf } from "vitest"
import { Stats, type HistogramOptions } from "@foldy/stats"

const { histogram } = Stats

const options = { breaks: [-5, 0, 5, 10, 20, 40], closed: "left", tails: "keep" } as const
const schema = Schema.Struct({ n: Schema.NullOr(Schema.Number) })

const summarize = (values: readonly (number | null)[], bounds: HistogramOptions = options) =>
  Frame.fromRows(values.map(n => ({ n }))).pipe(Frame.summarize($ => ({ counts: histogram($.n, bounds) })))

type Call = { readonly route: string; readonly status: "observed" | "cancelled"; readonly delayMin: number | null }
const inspectDelayTails = (calls: readonly Call[]) => Frame.fromRows(calls).pipe(
  Rows.where($ => $.status.eq("observed")),
  Frame.requireValues("delayMin"),
  Frame.groupBy($ => ({ route: $.route })),
  Frame.summarize($ => ({
    samples: Agg.count(),
    medianMin: Agg.quantile($.delayMin, 0.5, { method: "linear" }),
    p90Min: Agg.quantile($.delayMin, 0.9, { method: "linear" }),
    histogram: histogram($.delayMin, options),
  })),
  Columns.derive($ => ({ tailGapMin: $.p90Min.sub($.medianMin) })),
  Rows.orderBy($ => [$.tailGapMin.desc(), $.route.asc()]),
)
const observed = (delayMin: number, route = "M2"): Call => ({ route, status: "observed", delayMin })

layer(Frame.local)("Delay histogram", it => {
  it.effect("counts measured delays per route in the upper tail", () => Effect.gen(function*() {
    const single = inspectDelayTails([observed(41), { route: "M2", status: "cancelled", delayMin: null }])
    expect(Frame.explain(single).requires).toContain("agg.histogram")
    yield* Frame.check(single)
    const report = yield* Frame.collect(single)
    expectTypeOf(histogram).toEqualTypeOf<
      (value: Expr<number | null>, options: HistogramOptions) => Expr<readonly number[], "group">
    >()
    expectTypeOf(report[0]?.histogram).toEqualTypeOf<readonly number[] | undefined>()
    expect(report).toEqual([
      { route: "M2", samples: 1, medianMin: 41, p90Min: 41, tailGapMin: 0, histogram: [0, 0, 0, 0, 0, 0, 1] },
    ])

    expect(yield* Frame.collect(inspectDelayTails([observed(5), observed(40), observed(-6, "M1"), observed(41)]))).toEqual([
      { route: "M2", samples: 3, medianMin: 40, p90Min: expect.closeTo(40.8, 12), tailGapMin: expect.closeTo(0.8, 12), histogram: [0, 0, 0, 1, 0, 0, 2] },
      { route: "M1", samples: 1, medianMin: -6, p90Min: -6, tailGapMin: 0, histogram: [1, 0, 0, 0, 0, 0, 0] },
    ])
  }))

  it.effect("streamed values on boundaries enter the next bin and the plan captures the boundaries", () => Effect.gen(function*() {
    const breaks: number[] = [...options.breaks]
    const plan = Frame.fromStream(Stream.fromIterable([-6, -5, -1, 0, 4, 5, 10, 20, 40, 41, null].map(n => ({ n }))), { schema }).pipe(
      Frame.summarize($ => ({ counts: histogram($.n, { ...options, breaks }) })),
    )
    breaks.splice(0, breaks.length, 100)
    expect(yield* Frame.collect(plan)).toEqual([{ counts: [1, 2, 2, 1, 1, 1, 2] }])
  }))

  it.effect("no measurements leave zero counts and one boundary produces two tails", () => Effect.gen(function*() {
    for (const values of [[], [null, null]]) {
      expect(yield* Frame.collect(summarize(values))).toEqual([{ counts: [0, 0, 0, 0, 0, 0, 0] }])
    }
    expect(yield* Frame.collect(summarize([-1, -0, 0, null, 1], { ...options, breaks: [0] }))).toEqual([
      { counts: [1, 3] },
    ])
  }))

  it.effect("rejects invalid plans before reading input", () => Effect.gen(function*() {
    const input = Frame.fromStream(Stream.fail("unexpected-read"), { schema })
    const invalidOptions = [
      ...[[], [-0, 0], [5, 0], [NaN], [-Infinity], [Infinity], new Array<number>(1)].map(breaks => ({ ...options, breaks })),
      { ...options, closed: "right" } as unknown as HistogramOptions,
      { ...options, tails: "drop" } as unknown as HistogramOptions,
    ]
    for (const invalid of invalidOptions) {
      const plan = input.pipe(Frame.summarize($ => ({ counts: histogram($.n, invalid) })))
      expect(yield* Effect.flip(Frame.check(plan))).toMatchObject({ _tag: "InvalidPlan" })
      expect(yield* Effect.flip(Frame.collect(plan))).toMatchObject({ _tag: "InvalidPlan" })
    }
  }))

  it.effect("nonfinite and nonnumeric values never contribute to counts", () => Effect.gen(function*() {
    for (const n of [NaN, -Infinity, Infinity, "5", undefined]) {
      const plan = summarize([0, n as number])
      yield* Frame.check(plan)
      expect(yield* Effect.flip(Frame.collect(plan))).toMatchObject({
        _tag: "DataViolation",
        rule: typeof n === "number" ? "non-finite-aggregate-input" : "non-numeric-aggregate-input",
      })
    }
  }))

  it.effect("assigns exact values to bins before rounding", () => Effect.gen(function*() {
    const report = Frame.fromRows([{ n: 1 }]).pipe(Frame.summarize($ => ({
      counts: histogram($.n.sub(2 ** -54), { ...options, breaks: [1] }),
    })))
    expect(yield* Frame.collect(report)).toEqual([{ counts: [0, 1] }])
    const exact = report.pipe(Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }))
    expect(yield* Frame.collect(exact)).toEqual([{ counts: [1, 0] }])
  }))
})
