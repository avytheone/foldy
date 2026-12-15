import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import { Effect, pipe } from "effect"
import { alternatives, close, reference, rows, table } from "./fixtures.ts"

const counts = Frame.fromRows(Array.from({ length: 13 }, (_, i) => ({ a: i < 8, b: i < 6 || i === 8 })))
const groups = Frame.fromRows(rows.map((row, i) => ({ ...row, label: ["A", "B", "C"][Math.floor(i / 4)]! })))
const testPair = (result: { statistic: number; pValue: number }, expected: number[]) =>
  close([result.statistic, result.pValue], expected)

layer(Frame.local)("Tests and adjustments", it => {
  for (const alternative of alternatives) {
    it.effect(`matches SciPy likelihood ordering and confidence bounds, ${alternative}`, () => Effect.gen(function*() {
      const expected = reference.counts[alternative]
      const b = yield* table.pipe(Stats.binomialTest({ success: $ => $.group, probability: 0.35, alternative }))
      expect(b).toMatchObject({ successes: 7, n: 12, proportion: 7 / 12 })
      close([b.pValue, b.confidenceInterval.lower, b.confidenceInterval.upper], expected.binomial)
      const f = yield* Stats.fisherExact(counts, { group: $ => $.a, success: $ => $.b, alternative })
      expect(f.observed).toEqual([[6, 2], [1, 4]])
      testPair(f, expected.fisher)
    }))

    it.effect(`matches SciPy for asymptotic tests with ties, ${alternative}`, () => Effect.gen(function*() {
      const method = "asymptotic"
      const mw = yield* table.pipe(Stats.mannWhitney({ value: $ => $.x, group: $ => $.group, method, alternative }))
      testPair(mw, reference.ranks[alternative].mannWhitney)
      expect(mw.continuity).toBe(true)
      const w = yield* Stats.wilcoxon(table, { x: $ => $.x, y: $ => $.y, method, alternative })
      testPair(w, reference.ranks[alternative].wilcoxon)
      expect(w.zeros).toBe(1)
      expect(w.continuity).toBe(false)
    }))
  }

  it.effect("matches group tests and both chi-square conventions", () => Effect.gen(function*() {
    const expected = reference.groups
    const a = yield* Stats.anova(groups, { value: $ => $.x, group: $ => $.label })
    testPair(a, expected.anova)
    expect(a.groups).toHaveLength(3)
    expect(a.etaSquared).toBeCloseTo(a.sumSquaresBetween / (11 * reference.shape.variance))
    testPair(yield* Stats.kruskalWallis(groups, { value: $ => $.x, group: $ => $.label }), expected.kruskal)
    testPair(yield* Stats.jarqueBera(groups, { value: $ => $.x }), expected.jarqueBera)
    for (const correction of [false, true]) {
      const c = yield* counts.pipe(Stats.chiSquareTest({ row: $ => $.a, column: $ => $.b, correction }))
      testPair(c, correction ? expected.yates : expected.chiSquare)
      expect(c.df).toBe(1)
      expect(c.minExpected).toBeCloseTo(5 * 6 / 13)
      expect(c.cramersV).toBeCloseTo(Math.sqrt(expected.chiSquare[0]! / 13))
    }
    const bounded = yield* Effect.flip(Stats.chiSquareTest(groups, { row: $ => $.x, column: $ => $.y, maxCells: 5 }))
    expect(bounded).toMatchObject({ reason: "InvalidArgument" })
  }))

  it.effect("keeps the ANOVA effect size when the total sum of squares overflows", () => Effect.gen(function*() {
    const a = 5.8e153
    const data = Frame.fromRows([0, -2 * a, 0, 2 * a].map((x, i) => ({ x, first: i < 2 })))
    const result = yield* Stats.anova(data, { value: $ => $.x, group: $ => $.first })
    expect(result.sumSquaresBetween).toBe(result.sumSquaresWithin)
    expect(result.sumSquaresBetween + result.sumSquaresWithin).toBe(Infinity)
    expect(result.etaSquared).toBe(0.5)
  }))

  it.effect("exact signed ranks agree with all sign flips of nonzero midranks", () => Effect.gen(function*() {
    const data = Frame.fromRows([0, 1, -2, 2, 3].map(x => ({ x, y: 0 })))
    const ranks = [1, 2.5, 2.5, 4]
    const signs = Array.from({ length: 16 }, (_, mask) => ranks.reduce((s, r, i) => s + (mask & 1 << i ? r : 0), 0))
    const greater = yield* Stats.wilcoxon(data, { x: $ => $.x, y: $ => $.y, alternative: "greater" })
    expect(greater).toMatchObject({ n: 5, zeros: 1, method: "exact", positive: 7.5, negative: 2.5 })
    expect(greater.pValue).toBe(signs.filter(s => s >= 7.5).length / signs.length)
    const both = yield* Stats.wilcoxon(data, { x: $ => $.x, y: $ => $.y })
    expect(both.pValue).toBe(2 * greater.pValue)
    expect(both.statistic).toBe(2.5)
  }))

  it.effect("exact Mann–Whitney counts every group assignment, including equal scores", () => Effect.gen(function*() {
    const data = Frame.fromRows([3, 5, 2, 1, 3].map((x, i) => ({ x, member: i < 2 })))
    const mw = yield* Stats.mannWhitney(data, { value: $ => $.x, group: $ => $.member, alternative: "greater" })
    const ranks = [3.5, 5, 2, 1, 3.5]
    const sums = ranks.flatMap((x, i) => ranks.slice(i + 1).map(y => x + y))
    expect(mw).toMatchObject({ method: "exact", statistic: 5.5, superiority: 5.5 / 6, nTrue: 2, nFalse: 3 })
    expect(mw.pValue).toBe(sums.filter(v => v >= 8.5).length / sums.length)
  }))

  it.effect("selects asymptotic inference above exact limits, respecting explicit choices", () => Effect.gen(function*() {
    const large = Frame.fromRows(Array.from({ length: 55 }, (_, i) => ({ x: i, y: 1, group: i % 2 === 0 })))
    expect((yield* Stats.wilcoxon(large, { x: $ => $.x, y: $ => $.y })).method).toBe("asymptotic")
    expect((yield* Stats.mannWhitney(large, { value: $ => $.x, group: $ => $.group })).method).toBe("asymptotic")
    expect(yield* Effect.flip(Stats.wilcoxon(large, { x: $ => $.x, y: $ => $.y, method: "exact" })))
      .toMatchObject({ reason: "InvalidArgument" })
  }))

  it.effect("handles zero and all successes, and degenerate null hypotheses", () => Effect.gen(function*() {
    for (const success of [true, false]) {
      const data = Frame.fromRows(Array.from({ length: 8 }, () => ({ success })))
      const b = yield* Stats.binomialTest(data, { success: $ => $.success, probability: 0.5 })
      expect(b.pValue).toBeCloseTo(2 / 256, 13)
      expect(success ? b.confidenceInterval.upper : b.confidenceInterval.lower).toBe(+success)
      const impossible = yield* Stats.binomialTest(data, { success: $ => $.success, probability: +!success })
      expect(impossible.pValue).toBe(0)
    }
  }))

  it.effect("matches statsmodels with repeated, unsorted p-values", () => Effect.gen(function*() {
    const { raw } = reference.adjust
    const input = Object.freeze([...raw])
    for (const method of ["holm", "bonferroni", "benjamini-hochberg", "benjamini-yekutieli"] as const) {
      close(yield* pipe(input, Stats.adjustPValues({ method })), reference.adjust[method], 13)
      expect(yield* Stats.adjustPValues([], { method })).toEqual([])
    }
    expect(yield* Effect.flip(Stats.adjustPValues([0.3, NaN], { method: "holm" }))).toMatchObject({ reason: "InvalidArgument" })
  }))
})
