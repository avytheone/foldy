import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { Effect, Schema, Stream } from "effect"
import { alternatives, close, reference, rows, table } from "./fixtures.ts"

layer(Frame.local)("Frame statistics", it => {
  it.effect("treats a value as one observation and reports omissions and robust spread", () => Effect.gen(function*() {
    const input = Frame.fromRows([2, 4, null, 10, 20].map(days => ({ days })))
    const summary = yield* input.pipe(Stats.describe({ value: $ => $.days }))
    expect(summary).toMatchObject({ n: 4, dropped: 1, mean: 9, q1: 3.5, median: 7, q3: 12.5, min: 2, max: 20, iqr: 9, mad: 4 })
    const { skewness, excessKurtosis, mad, variance } = yield* Stats.describe(table, { value: $ => $.x })
    const expected = reference.shape
    close([skewness, excessKurtosis, mad, variance], [expected.skewness, expected.excessKurtosis, expected.mad, expected.variance])
    const one = yield* Stats.describe(Frame.fromRows([{ x: 0 }]), { value: $ => $.x })
    expect(one).toMatchObject({ n: 1, mean: 0, variance: null, standardError: null, excessKurtosis: null })
    const ecdf = yield* Stats.empirical(input, { value: $ => $.days })
    expect([ecdf.cdf(4), ecdf.survival(10), yield* ecdf.quantile(0.5), yield* ecdf.quantile(0.9)]).toEqual([0.5, 0.25, 4, 20])
    expect(yield* Effect.flip(ecdf.quantile(1.1))).toMatchObject({ reason: "InvalidArgument" })
  }))

  for (const alternative of alternatives) {
    it.effect(`matches SciPy correlations with ties, ${alternative}`, () => Effect.gen(function*() {
      const expected = reference.association[alternative]
      for (const method of ["pearson", "spearman", "kendall"] as const) {
        const r = yield* table.pipe(Stats.correlation({ method, x: $ => $.x, y: $ => $.y, alternative }))
        close([r.coefficient, r.pValue], expected[method])
        if (method === "pearson") close([r.confidenceInterval!.lower, r.confidenceInterval!.upper], expected.interval)
        else expect(r.confidenceInterval).toBeNull()
      }
    }))

    it.effect(`matches SciPy t statistics, p-values, degrees of freedom and intervals, ${alternative}`, () => Effect.gen(function*() {
      const expected = reference.means[alternative]
      const tests = {
        single: yield* Stats.tTest(table, { value: $ => $.x, nullValue: 11, alternative }),
        paired: yield* Stats.pairedTTest(table, { x: $ => $.x, y: $ => $.y, alternative }),
        welch: yield* table.pipe(Stats.independentTTest({ value: $ => $.x, group: $ => $.group, alternative })),
        pooled: yield* Stats.independentTTest(table, { value: $ => $.x, group: $ => $.group, variance: "pooled", alternative }),
      }
      for (const name of ["single", "paired", "welch", "pooled"] as const) {
        const t = tests[name], ci = t.confidenceInterval
        close([t.statistic, t.pValue, t.df, ci.lower, ci.upper], expected[name], 9)
        expect(t.n).toBe(12)
      }
      expect(tests.welch.method).toBe("welch")
      expect(tests.welch.estimate).toBeCloseTo(tests.welch.meanTrue - tests.welch.meanFalse, 13)
    }))
  }

  it.effect("maps every empirical CDF step back to its observation despite rounding", () => Effect.gen(function*() {
    const input = Frame.fromRows(Array.from({ length: 25 }, (_, i) => ({ value: i + 1 })))
    const sample = yield* Stats.empirical(input, { value: $ => $.value })
    for (let x = 1; x <= 25; x++) expect(yield* sample.quantile(sample.cdf(x))).toBe(x)
    expect(yield* sample.quantile(0.28 + Number.EPSILON)).toBe(8)
  }))

  it.effect("reports overflow in sample variance and covariance without losing correlation", () => Effect.gen(function*() {
    const input = Frame.fromRows([{ x: -1e200 }, { x: 1e200 }])
    expect(yield* Effect.flip(Stats.describe(input, { value: $ => $.x }))).toMatchObject({ reason: "NumericRange" })
    expect(yield* Effect.flip(Stats.covarianceMatrix(input, { columns: $ => ({ x: $.x }) }))).toMatchObject({ reason: "NumericRange" })
    expect((yield* Stats.correlationMatrix(input, { columns: $ => ({ x: $.x }) })).values.x.x).toBe(1)
  }))

  it.effect("avoids cancellation when forming the contrast to a large null mean", () => Effect.gen(function*() {
    const base = 2 ** 52
    const input = Frame.fromRows([{ x: base }, { x: base + 1 }])
    const t = yield* Stats.tTest(input, { value: $ => $.x, nullValue: base })
    expect(t.statistic).toBeCloseTo(1, 13)
    expect(t.pValue).toBeCloseTo(0.5, 13)
  }))

  it.effect("retains paired differences below the spacing of a large target", () => Effect.gen(function*() {
    const nullValue = 2 ** 55
    // Each x − y rounds to x, but the four centered differences are −1, −1, −1, −2.
    const input = Frame.fromRows([1, 1, 1, 2].map(y => ({ x: nullValue, y })))
    const t = yield* Stats.pairedTTest(input, { x: $ => $.x, y: $ => $.y, nullValue })
    expect(t).toMatchObject({ estimate: nullValue, standardError: 0.25, statistic: -5, cohensD: -2.5 })
  }))

  it.effect("subtracts the independent-group target before rounding the contrast", () => Effect.gen(function*() {
    const nullValue = 2 ** 55
    const input = Frame.fromRows([nullValue, nullValue, 0, 2].map((x, i) => ({ x, group: i < 2 })))
    for (const variance of ["welch", "pooled"] as const) {
      const t = yield* Stats.independentTTest(input, { value: $ => $.x, group: $ => $.group, variance, nullValue })
      expect(t.estimate).toBe(nullValue)
      close([t.standardError, t.statistic, t.cohensD], [1, -1, -1])
      if (variance === "welch") expect(t.pValue).toBeCloseTo(0.5, 13)
    }
  }))

  it.effect("bootstraps whole clusters identically on arrays and projected frames", () => Effect.gen(function*() {
    const data = rows.map((row, i) => ({ ...row, week: Math.floor(i / 3) }))
    const input = Frame.fromRows([{ ...data[0]!, x: null }, ...data])
    const expected = yield* Stats.bootstrapMean(data, { value: row => row.x - row.y, clusterBy: row => row.week })
    const interval = yield* input.pipe(Stats.bootstrapMean({ value: $ => $.x.sub($.y), clusterBy: $ => $.week }))
    expect(interval).toEqual({ ...expected, n: 12, dropped: 1, clusters: 4 })
    const limited = yield* Effect.flip(Stats.bootstrapMean(input, { value: $ => $.x, clusterBy: $ => $.week, maxRows: 12 }))
    expect(limited).toMatchObject({ _tag: "OutputLimitExceeded" })
    const invalid = yield* Effect.flip(Stats.bootstrapMean(input, { value: $ => $.x, clusterBy: $ => $.week, missing: "fail" }))
    expect(invalid).toMatchObject({ reason: "InvalidObservation", row: 1 })
  }))

  it.effect("drops whole pairs, never aligns separately filtered columns, and counts incomplete rows", () => Effect.gen(function*() {
    const input = Frame.fromRows([{ x: 10, y: null }, ...rows, { x: null, y: 1 }])
    const fit = yield* Stats.pairedTTest(input, { x: $ => $.x, y: $ => $.y })
    expect(fit).toMatchObject({ n: 12, dropped: 2 })
    expect(fit.estimate).toBeCloseTo(29 / 12)
    const strict = yield* Effect.flip(Stats.pairedTTest(input, { x: $ => $.x, y: $ => $.y, missing: "fail" }))
    expect(strict).toMatchObject({ _tag: "StatsError", reason: "InvalidObservation", row: 1, column: "y" })
    const limited = yield* Effect.flip(Stats.describe(input, { value: $ => $.x, maxRows: 13 }))
    expect(limited).toMatchObject({ _tag: "OutputLimitExceeded", maxRows: 13 })
  }))

  it.effect("builds a symmetric complete-case matrix, including constant columns and unusual names", () => Effect.gen(function*() {
    const data = Frame.fromRows([...rows.map(row => ({ ...row, constant: 12 })), { x: 1, y: 4, group: true, constant: null }])
    for (const method of ["pearson", "spearman", "kendall"] as const) {
      const matrix = yield* data.pipe(Stats.correlationMatrix({
        columns: $ => ({ ["__proto__"]: $.x, y: $.y, c: $.constant }), method,
      }))
      expect(matrix).toMatchObject({ n: 12, dropped: 1 })
      expect(matrix.values.y.__proto__).toBeCloseTo(reference.association["two-sided"][method][0]!, 12)
      expect(matrix.values.__proto__.y).toBe(matrix.values.y.__proto__)
      expect(matrix.values.y.c).toBeNull()
      expect(matrix.values.c.c).toBeNull()
      expect(matrix.values.y.y).toBe(1)
    }
    const covariance = yield* Stats.covarianceMatrix(table, { columns: $ => ({ a: $.x, b: $.x.mul(2) }) })
    expect(covariance.values.a.b).toBeCloseTo(2 * reference.shape.variance, 12)
  }))

  it.effect("matrix and pair estimates agree across batch and rank boundaries", () => Effect.gen(function*() {
    const data = Frame.fromRows(Array.from({ length: 4600 }, (_, i) => ({
      x: 2 ** 52 + i % 23, y: (i % 7) * (i < 4096 ? 1e-80 : 1e40),
    })))
    for (const method of ["pearson", "spearman", "kendall"] as const) {
      const matrix = yield* Stats.correlationMatrix(data, { columns: $ => ({ a: $.x, b: $.y }), method })
      const pair = yield* Stats.correlation(data, { x: $ => $.x, y: $ => $.y, method })
      expect(matrix.values.b.a).toBe(pair.coefficient)
    }
  }))

  it.effect("validates options and captures thrown selectors before reading", () => Effect.gen(function*() {
    let calls = 0
    const input = Frame.fromEffect(Effect.sync(() => { calls++; return rows }))
    const task = input.pipe(Stats.describe({ value: $ => $.x }))
    expect(calls).toBe(0)
    const invalid = yield* Effect.flip(Stats.tTest(input, { value: $ => $.x, confidence: 1 }))
    expect(invalid).toMatchObject({ _tag: "StatsError", reason: "InvalidArgument" })
    const cause = new Error("broken selector")
    expect(yield* Effect.flip(Stats.correlation(input, { x: () => { throw cause }, y: $ => $.y })))
      .toMatchObject({ _tag: "StatsError", reason: "SelectorFailed", cause })
    expect(calls).toBe(0)
    yield* task
    expect(calls).toBe(1)
    yield* Frame.withMaterialized(input, snapshot => Effect.all([
      Stats.describe(snapshot, { value: $ => $.x }),
      Stats.correlation(snapshot, { x: $ => $.x, y: $ => $.y }),
    ]))
    expect(calls).toBe(2)
  }))

  it.effect("keeps a late failure in the source channel", () => Effect.gen(function*() {
    const source = Stream.concat(Stream.make({ x: 1 }, { x: 2 }), Stream.fail("offline" as const))
    const input = Frame.fromStream(source, { schema: Schema.Struct({ x: Schema.Number }) })
    expect(yield* Effect.flip(Stats.describe(input, { value: $ => $.x }))).toBe("offline")
  }))

  it.effect("rejects undefined inference and nonfinite measurements with a reason", () => Effect.gen(function*() {
    const constant = Frame.fromRows([1, 1, 1, 1].map(x => ({ x })))
    expect(yield* Effect.flip(Stats.correlation(constant, { x: $ => $.x, y: $ => $.x }))).toMatchObject({ reason: "ConstantSample" })
    expect(yield* Effect.flip(Stats.tTest(constant, { value: $ => $.x }))).toMatchObject({ reason: "ConstantSample" })
    expect(yield* Effect.flip(Stats.describe(Frame.fromRows([{ x: NaN }]), { value: $ => $.x })))
      .toMatchObject({ reason: "InvalidObservation", column: "value", row: 1 })
    expect(yield* Effect.flip(Stats.describe(Frame.fromRows([{ x: null }]), { value: $ => $.x })))
      .toMatchObject({ reason: "InsufficientData" })
  }))
})
