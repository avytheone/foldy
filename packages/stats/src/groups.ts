import { fail, result } from "./error.ts"
import type { TestResult } from "./internal/inference.ts"
import { center, moments, shapeOf, sum } from "./internal/numbers.ts"
import { atLeast, type Category, groupsOf, single, statistic } from "./internal/sample.ts"
import { fRatio } from "./internal/special.ts"

export interface AnovaResult extends TestResult {
  readonly dfBetween: number
  readonly dfWithin: number
  readonly sumSquaresBetween: number
  readonly sumSquaresWithin: number
  readonly etaSquared: number
  readonly groups: ReadonlyArray<{ readonly label: Category; readonly n: number; readonly mean: number }>
}

export const anova = statistic("anova", { value: "number", group: "category" },
  () => ({ n, dropped, data: { value, group } }): AnovaResult => {
    const groups = groupsOf(value, group)
    const dfBetween = groups.size - 1, dfWithin = n - groups.size
    atLeast(dfWithin, 1, "Residual variation")
    const overall = moments(value)
    let between = 0, within = 0
    const summaries = Array.from(groups, ([label, sample]) => {
      const totals = moments(sample)
      const delta = totals.difference(overall)!
      between += sample.length * delta ** 2
      const { unit, centered } = center(sample)
      within += sum(sample.length, i => (centered[i]! * unit) ** 2)
      return { label, n: sample.length, mean: totals.mean()! }
    })
    result(between, "Between-group sum of squares")
    result(within, "Within-group sum of squares")
    if (within === 0) fail("ConstantSample", "One-way ANOVA requires nonzero within-group variation")
    const statistic = result((between / dfBetween) / (within / dfWithin), "F statistic")
    // Both sums can be finite even when their sum would overflow.
    const scale = Math.max(between, within)
    const etaSquared = (between / scale) / (between / scale + within / scale)
    return {
      n, dropped, dfBetween, dfWithin, statistic, groups: summaries,
      sumSquaresBetween: between, sumSquaresWithin: within, etaSquared,
      pValue: result(fRatio(dfBetween, dfWithin, statistic, true), "ANOVA p-value"),
    }
  },
)

export interface JarqueBeraResult extends TestResult {
  readonly skewness: number
  readonly excessKurtosis: number
}

export const jarqueBera = statistic("jarqueBera", single, () => ({ n, dropped, data: { value } }): JarqueBeraResult => {
  atLeast(n, 4, "Jarque–Bera")
  const shape = shapeOf(value)
  if (shape === null) fail("ConstantSample", "Jarque–Bera requires variation")
  const statistic = n / 6 * (shape.skewness ** 2 + shape.excessKurtosis ** 2 / 4)
  return { n, dropped, ...shape, statistic, pValue: Math.exp(-statistic / 2) }
})
