import { fail, probability, result } from "./error.ts"
import { binomialProbabilities } from "./internal/binomial.ts"
import { type Alternative, checkAlternative, type ConfidenceInterval, type ConfidenceOptions, confidenceOptions, type TestOptions, type TestResult } from "./internal/inference.ts"
import { sum } from "./internal/numbers.ts"
import { atLeast, type Category, statistic } from "./internal/sample.ts"
import { betaQuantile, gammaRatio } from "./internal/special.ts"

export interface BinomialTestOptions extends ConfidenceOptions {
  /** Probability of a success under the null hypothesis. */
  readonly probability: number
}
export interface BinomialTestResult extends TestResult {
  readonly alternative: Alternative
  readonly probability: number
  readonly successes: number
  readonly proportion: number
  readonly confidenceInterval: ConfidenceInterval
}

// Two-sided exact binomial p: count every outcome with mass <= the
// observed mass. The opposite tail starts on the far side of the mode.
function binomialP(n: number, k: number, p: number, alternative: Alternative) {
  const { cdf, survival, logPmf } = binomialProbabilities(n, p)
  if (alternative === "less") return cdf(k)
  if (alternative === "greater") return survival(k - 1)
  if (k === n * p) return 1
  if (p === 0 || p === 1) return 0
  const cutoff = logPmf(k) + Math.log1p(1e-12)
  const mode = Math.min(n, Math.floor((n + 1) * p))
  if (logPmf(mode) <= cutoff) return 1
  const left = k < mode
  let inside = mode, outside = left ? n + 1 : -1
  while (Math.abs(outside - inside) > 1) {
    const mid = Math.floor((inside + outside) / 2)
    if (logPmf(mid) <= cutoff) outside = mid
    else inside = mid
  }
  const lo = left ? k : outside, hi = left ? outside : k
  return Math.min(1, cdf(lo) + survival(hi - 1))
}

export const binomialTest = statistic("binomialTest", { success: "boolean" }, (options: BinomialTestOptions) => {
  const { level, tail, alternative } = confidenceOptions(options)
  const p = probability(options.probability, "probability")
  return ({ n, dropped, data: { success } }): BinomialTestResult => {
    atLeast(n, 1, "binomialTest")
    const k = sum(n, i => success[i] ? 1 : 0)
    return {
      n, dropped, alternative, probability: p, successes: k, proportion: k / n, statistic: k / n,
      pValue: result(binomialP(n, k, p, alternative), "Binomial p-value"),
      confidenceInterval: {
        level,
        lower: k === 0 || alternative === "less" ? 0 : betaQuantile(k, n - k + 1, tail),
        upper: k === n || alternative === "greater" ? 1 : betaQuantile(k + 1, n - k, tail, true),
      },
    }
  }
})

type Table2x2 = readonly [readonly [number, number], readonly [number, number]]
export interface FisherExactResult extends TestResult {
  readonly alternative: Alternative
  readonly oddsRatio: number
  /** Rows: group true, false. Columns: success, failure. */
  readonly observed: Table2x2
}

// Conditional hypergeometric distribution, scaled by the probability of
// the mode. Recur outwards to keep all terms <= 1, even in a remote tail.
function fisherP(n: number, row: number, column: number, a: number, alternative: Alternative) {
  const min = Math.max(0, row + column - n), max = Math.min(row, column)
  const mode = Math.max(min, Math.min(max, Math.floor((row + 1) * (column + 1) / (n + 2))))
  const masses = new Float64Array(max - min + 1)
  masses[mode - min] = 1
  for (let k = mode; k > min; k--) {
    masses[k - min - 1] = masses[k - min]! * k * (n - row - column + k) / ((row - k + 1) * (column - k + 1))
  }
  for (let k = mode; k < max; k++) {
    masses[k - min + 1] = masses[k - min]! * (row - k) * (column - k) / ((k + 1) * (n - row - column + k + 1))
  }
  const cutoff = masses[a - min]! * (1 + 1e-12)
  const selected = sum(masses.length, i => {
    const include = alternative === "two-sided" ? masses[i]! <= cutoff
      : alternative === "less" ? min + i <= a : min + i >= a
    return include ? masses[i]! : 0
  })
  return selected / sum(masses.length, i => masses[i]!)
}

export const fisherExact = statistic("fisherExact", { group: "boolean", success: "boolean" }, (options: TestOptions) => {
  const alternative = checkAlternative(options.alternative)
  return ({ n, dropped, data: { group, success } }): FisherExactResult => {
    let a = 0, b = 0, c = 0, d = 0
    for (let i = 0; i < n; i++) {
      if (group[i]) { if (success[i]) a++; else b++ }
      else { if (success[i]) c++; else d++ }
    }
    if (Math.min(a + b, c + d, a + c, b + d) === 0) fail("InsufficientData", "Fisher's test needs both groups and both outcomes")
    const oddsRatio = a * d / (b * c)
    return {
      n, dropped, alternative, observed: [[a, b], [c, d]], oddsRatio, statistic: oddsRatio,
      pValue: fisherP(n, a + b, a + c, a, alternative),
    }
  }
})

export interface ChiSquareOptions {
  /** Apply Yates' continuity correction to a 2 by 2 table. Default false. */
  readonly correction?: boolean
  /** Bound the dense table, default one million cells. */
  readonly maxCells?: number
}
export interface ChiSquareResult extends TestResult {
  readonly df: number
  readonly rows: readonly Category[]
  readonly columns: readonly Category[]
  readonly observed: ReadonlyArray<ReadonlyArray<number>>
  readonly expected: ReadonlyArray<ReadonlyArray<number>>
  readonly minExpected: number
  /** Based on the uncorrected Pearson statistic. */
  readonly cramersV: number
  readonly corrected: boolean
}

export const chiSquareTest = statistic("chiSquareTest", { row: "category", column: "category" },
  ({ correction = false, maxCells = 1_000_000 }: ChiSquareOptions) => {
    if (typeof correction !== "boolean") fail("InvalidArgument", "correction must be boolean")
    if (!Number.isSafeInteger(maxCells) || maxCells < 1) fail("InvalidArgument", "maxCells must be a positive safe integer")
    return ({ n, dropped, data: { row, column } }): ChiSquareResult => {
      const rows = [...new Set(row)], columns = [...new Set(column)]
      const r = rows.length, c = columns.length
      if (r < 2 || c < 2) fail("InsufficientData", "Independence requires at least two rows and two columns")
      if (r * c > maxCells) fail("InvalidArgument", `A ${r} by ${c} table exceeds maxCells (${maxCells})`)
      if (correction && r * c !== 4) fail("InvalidArgument", "Continuity correction requires a 2 by 2 table")
      const rowIndex = new Map(rows.map((x, i) => [x, i])), columnIndex = new Map(columns.map((x, i) => [x, i]))
      const observed = rows.map(() => Array<number>(c).fill(0))
      const nr = new Float64Array(r), nc = new Float64Array(c)
      for (let i = 0; i < n; i++) {
        const a = rowIndex.get(row[i]!)!, b = columnIndex.get(column[i]!)!
        observed[a]![b]!++
        nr[a]!++
        nc[b]!++
      }
      let minExpected = Infinity, uncorrected = 0, statistic = 0
      const expected = observed.map((counts, i) => counts.map((count, j) => {
        const e = nr[i]! * nc[j]! / n
        minExpected = Math.min(e, minExpected)
        const diff = Math.abs(count - e)
        uncorrected += diff ** 2 / e
        statistic += (correction ? Math.max(0, diff - 0.5) : diff) ** 2 / e
        return e
      }))
      const df = (r - 1) * (c - 1)
      return {
        n, dropped, rows, columns, observed, expected, statistic, df, minExpected, corrected: correction,
        pValue: result(gammaRatio(df / 2, statistic / 2, true), "Chi-square p-value"),
        cramersV: Math.sqrt(uncorrected / (n * Math.min(r - 1, c - 1))),
      }
    }
  },
)
