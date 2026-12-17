import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Float64Moments } from "@foldy/frame/adapter"
import { Effect, Schema, Stream } from "effect"
import { test } from "vitest"

type Row = { x: number | null; y: number | null }
const plan = <E, R>(input: Frame<Row, E, R>) => input.pipe(Frame.summarize($ => ({
  variance: Frame.variance($.x),
  population: Frame.variance($.x, { ddof: 0 }),
  sd: Frame.stdDev($.x),
  cov: Frame.covariance($.x, $.y),
  r: Frame.correlation($.x, $.y),
})))
const exact = Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" })

test("batch cross-products equal streaming moments across the binary64 exponent range", () => {
  const columns = [
    [2 ** 52, 2 ** 52 + 1, 2 ** 52 + 2, 0, 0, 0, 0],
    [0, -0, 0, 1, -3, 5, 0.1],
    [Number.MAX_VALUE, Number.MIN_VALUE, -Number.MAX_VALUE, 2, 1, -9, 2 ** -1022],
    [-1e-260, 1e-280, 1e-276, -1.5e-290, 1e-299, 2e-290, -2e-280],
    [3, 3, 3, 3, 3, 3, 3],
  ]
  const matrix = Float64Moments.pairwise(columns.length)
  matrix.addBatch(columns, 0, 3)
  matrix.addBatch(columns, 3, 7)
  for (const [i, x] of columns.entries()) {
    for (const [j, y] of columns.entries()) {
      const expected = new Float64Moments()
      x.forEach((v, k) => expected.add(v, y[k]!))
      const actual = matrix.pair(i, j)
      expect(actual.count).toBe(x.length)
      expect(actual.mean()).toBe(expected.mean())
      expect(actual.stdDev()).toBe(expected.stdDev())
      expect(actual.correlation()).toBe(expected.correlation())
      expect(actual.covariance()).toBe(expected.covariance())
      expect(actual.covariance(0)).toBe(expected.covariance(0))
    }
  }
})

layer(Frame.local)("Second moments", it => {
  it.effect("skips missing optional measurements while keeping zero", () => Effect.gen(function*() {
    const data = Frame.fromRows<{ x?: number | null | undefined; y: number }>([
      { y: 3 }, { x: 0, y: 1 }, { x: null, y: 5 }, { x: undefined, y: 6 }, { x: 4, y: 3 },
    ])
    const query = data.pipe(Frame.summarize($ => ({
      mean: Frame.mean($.x), adjusted: Frame.mean($.x.fillNull(0)),
      root: Frame.mean($.x.sqrt()), sd: Frame.stdDev($.x), r: Frame.correlation($.x, $.y),
      cov: Frame.covariance($.x, $.y), median: Frame.quantile($.x, 0.5, { method: "linear" }),
    })))
    for (const plan of [query, query.pipe(exact)]) {
      expect(yield* Frame.collect(plan)).toEqual([{ mean: 2, adjusted: 0.8, root: 1, sd: Math.sqrt(8), r: 1, cov: 4, median: 2 }])
    }
  }))

  it.effect("transforms measurements in row and group expressions with explicit domains", () => Effect.gen(function*() {
    const data = Frame.fromRows([{ x: 4 }, { x: null }])
    const features = data.pipe(Frame.select($ => ({ root: $.x.sqrt(), original: $.x.log().exp() })))
    expect(yield* Frame.collect(features)).toEqual([{ root: 2, original: 4 }, { root: null, original: null }])
    const aggregate = data.pipe(Frame.summarize($ => ({ rms: Frame.mean($.x.mul($.x)).sqrt() })))
    expect(yield* Frame.collect(aggregate.pipe(exact))).toEqual([{ rms: 4 }])
    for (const op of ["log", "sqrt", "exp"] as const) {
      const bad = Frame.fromRows([{ x: op === "exp" ? 1000 : -1 }]).pipe(Frame.select($ => ({ value: $.x[op]() })))
      expect(yield* Effect.flip(Frame.collect(bad))).toMatchObject({ _tag: "DataViolation" })
    }
  }))

  it.effect("uses the same complete pairs for both centers, with independent univariate counts", () => Effect.gen(function*() {
    const rows = [{ x: 1, y: 6 }, { x: null, y: 100 }, { x: 2, y: 4 }, { x: 3, y: null }]
    const query = plan(Frame.fromRows(rows))
    expect(Frame.explain(query).requires).toEqual(expect.arrayContaining(["agg.variance", "agg.stdDev", "agg.covariance", "agg.correlation"]))
    const expected = [{ variance: 1, population: 2 / 3, sd: 1, cov: -1, r: -1 }]
    expect(yield* Frame.collect(query)).toEqual(expected)
    expect(yield* Frame.collect(query.pipe(exact))).toEqual(expected)
    const numeric = Schema.NullOr(Schema.Number)
    const stream = Frame.fromStream(Stream.fromIterable(rows.toReversed()), { schema: Schema.Struct({ x: numeric, y: numeric }) })
    expect(yield* Frame.collect(plan(stream))).toEqual(expected)
  }))

  it.effect("makes the singleton, constant and empty cases explicit", () => Effect.gen(function*() {
    const none = { variance: null, population: null, sd: null, cov: null, r: null }
    for (const rows of [[], [{ x: null, y: 0 }]]) expect(yield* Frame.collect(plan(Frame.fromRows<Row>(rows)))).toEqual([none])
    expect(yield* Frame.collect(plan(Frame.fromRows([{ x: 4, y: 1 }])))).toEqual([{ ...none, population: 0 }])
    const constant = plan(Frame.fromRows([{ x: 4, y: 1 }, { x: 4, y: 3 }]))
    expect(yield* Frame.collect(constant)).toEqual([{ variance: 0, population: 0, sd: 0, cov: 0, r: null }])
  }))

  it.effect("preserves fractional distinctions in an exact plan up to an explicit root", () => Effect.gen(function*() {
    const query = Frame.fromRows([{ x: 0 }, { x: 1 }, { x: 2 }]).pipe(
      Frame.derive($ => ({ y: $.x.div(3).add(2 ** 54) })),
      Frame.summarize($ => ({
        v: Frame.variance($.y).mul(9).eq(1), c: Frame.covariance($.x, $.y).mul(3).eq(1),
        sd: Frame.stdDev($.y), r: Frame.correlation($.x, $.y),
      })),
    )
    expect(yield* Frame.collect(query.pipe(exact))).toEqual([{ v: true, c: true, sd: 1 / 3, r: 1 }])
    expect(yield* Frame.collect(query)).toEqual([{ v: false, c: false, sd: 0, r: null }])
  }))

  it.effect("avoids overflow, underflow and cancellation in spread and correlation", () => Effect.gen(function*() {
    const huge = 1e300, tiny = 1e-300
    for (const magnitude of [huge, tiny, Number.MIN_VALUE]) {
      const query = plan(Frame.fromRows([-1, 0, 1].map(i => ({ x: magnitude * i, y: -i * huge }))))
      for (const mode of [query, query.pipe(exact)]) {
        const [row] = yield* Frame.collect(mode)
        expect(row!.sd).toBe(magnitude)
        expect(row!.r).toBe(-1)
      }
    }
    const query = plan(Frame.fromRows([0, 1, 2].map(i => ({ x: 2 ** 52 + i, y: 2 ** 52 - i }))))
    expect(yield* Frame.collect(query)).toMatchObject([{ sd: 1, variance: 1, cov: -1, r: -1 }])
  }))

  it.effect("checks ddof without reading and rejects nonfinite participating observations", () => Effect.gen(function*() {
    for (const ddof of [-1, 1.5, NaN, Infinity, 2 ** 53]) {
      const input = Frame.fromEffect(Effect.fail("opened") as Effect.Effect<readonly Row[], string>)
      const bad = input.pipe(Frame.summarize($ => ({ v: Frame.covariance($.x, $.y, { ddof }) })))
      expect(yield* Effect.flip(Frame.check(bad))).toMatchObject({ _tag: "InvalidPlan" })
      expect(yield* Effect.flip(Frame.collect(bad))).toMatchObject({ _tag: "InvalidPlan" })
    }
    for (const y of [Infinity, NaN, "7" as unknown as number]) {
      const input = Frame.fromRows([{ x: 1, y }])
      expect(yield* Effect.flip(Frame.collect(plan(input)))).toMatchObject({ _tag: "DataViolation" })
      expect(yield* Frame.collect(plan(Frame.fromRows([{ x: null, y }])))).toMatchObject([{ cov: null, r: null }])
    }
  }))
})
