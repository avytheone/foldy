import { fail, result } from "./error.ts"
import { type Alternative, checkAlternative, pValue, type TestOptions, type TestResult } from "./internal/inference.ts"
import { differences, ranks, sum, tieAdjustment } from "./internal/numbers.ts"
import { atLeast, groupsOf, independent, pair, statistic } from "./internal/sample.ts"
import { gammaRatio, normalCdf } from "./internal/special.ts"

export type RankMethod = "auto" | "exact" | "asymptotic"
export interface RankTestOptions extends TestOptions {
  /** Exact conditional enumeration for small samples, tie-corrected normal approximation otherwise. */
  readonly method?: RankMethod
  /** Applies only to the normal approximation. */
  readonly continuity?: boolean
}
interface RankResult extends TestResult {
  readonly alternative: Alternative
  readonly method: Exclude<RankMethod, "auto">
  readonly continuity: boolean
}
export interface MannWhitneyResult extends RankResult {
  readonly nTrue: number
  readonly nFalse: number
  /** P(X > Y) + P(X = Y) / 2 for a random true/false pair from this sample. */
  readonly superiority: number
}
export interface WilcoxonResult extends RankResult {
  readonly zeros: number
  readonly positive: number
  readonly negative: number
}
export interface KruskalWallisResult extends TestResult {
  readonly df: number
}

function rankOptions(options: RankTestOptions, limit: number, defaultContinuity: boolean) {
  const { method = "auto", continuity = defaultContinuity } = options
  const alternative = checkAlternative(options.alternative)
  if (typeof continuity !== "boolean") fail("InvalidArgument", "continuity must be boolean")
  if (method !== "auto" && method !== "exact" && method !== "asymptotic") fail("InvalidArgument", "Unknown rank test method")
  return (n: number) => {
    if (method === "exact" && n > limit) fail("InvalidArgument", `Exact enumeration supports at most ${limit} observations`)
    const exact = method === "exact" || (method === "auto" && n <= limit)
    return { alternative, method: exact ? "exact" : "asymptotic", continuity: !exact && continuity } as const
  }
}

function normalP(delta: number, variance: number, { alternative, continuity }: Pick<RankResult, "alternative" | "continuity">) {
  if (!(variance > 0)) fail("ConstantSample", "The rank statistic has zero variance")
  const direction = alternative === "greater" ? 1 : alternative === "less" ? -1 : Math.sign(delta)
  const corrected = delta - (continuity ? 0.5 * direction : 0)
  return pValue(corrected / Math.sqrt(variance), alternative, normalCdf)
}

// Double midranks to obtain integer subset sums. Equal ranks still label
// distinct observations, so ties retain their correct multiplicities.
function exactP(ranks: number[], observed: number, alternative: Alternative, fixedSize?: number) {
  const size = ranks.length * (ranks.length + 1) + 1
  const counts = Array.from({ length: (fixedSize ?? 0) + 1 }, () => new Float64Array(size))
  counts[0]![0] = 1
  let total = 0
  for (const rank of ranks) {
    const step = 2 * rank
    total += step
    for (let k = fixedSize ?? 0; k >= (fixedSize === undefined ? 0 : 1); k--) {
      const current = counts[k]!, source = counts[fixedSize === undefined ? k : k - 1]!
      for (let j = total; j >= step; j--) current[j]! += source[j - step]!
    }
  }
  const distribution = counts[fixedSize ?? 0]!
  let lower = 0, upper = 0, denominator = 0
  for (let i = 0; i <= total; i++) {
    const ways = distribution[i]!
    denominator += ways
    if (i <= observed * 2) lower += ways
    if (i >= observed * 2) upper += ways
  }
  const chosen = alternative === "less" ? lower : alternative === "greater" ? upper : 2 * Math.min(lower, upper)
  return Math.min(1, chosen / denominator)
}

export const mannWhitney = statistic("mannWhitney", independent, (options: RankTestOptions) => {
  const configure = rankOptions(options, 40, true)
  return ({ n, dropped, data: { value, group } }): MannWhitneyResult => {
    const a = sum(n, i => group[i] ? 1 : 0), b = n - a
    if (a === 0 || b === 0) fail("InsufficientData", "Mann–Whitney requires observations in both groups")
    const settings = configure(n)
    const ranked = ranks(value)
    const total = sum(n, i => group[i] ? ranked.ranks[i]! : 0)
    const u = total - a * (a + 1) / 2
    const variance = a * b / 12 * (n + 1 - tieAdjustment(ranked.ties) / (n * (n - 1)))
    const p = settings.method === "exact" ? exactP(ranked.ranks, total, settings.alternative, a)
      : normalP(u - a * b / 2, variance, settings)
    return { n, dropped, ...settings, nTrue: a, nFalse: b, statistic: u, superiority: u / (a * b), pValue: p }
  }
})

export const wilcoxon = statistic("wilcoxon", pair, (options: RankTestOptions) => {
  const configure = rankOptions(options, 50, false)
  return ({ n, dropped, data: { x, y } }): WilcoxonResult => {
    const diffs = differences(x, y).filter(d => d !== 0)
    const count = diffs.length
    atLeast(count, 1, "Wilcoxon signed ranks after excluding zero differences")
    const settings = configure(count)
    const ranked = ranks(diffs.map(Math.abs))
    const positive = sum(count, i => diffs[i]! > 0 ? ranked.ranks[i]! : 0)
    const negative = count * (count + 1) / 2 - positive
    const variance = sum(count, i => ranked.ranks[i]! ** 2) / 4
    const p = settings.method === "exact" ? exactP(ranked.ranks, positive, settings.alternative)
      : normalP((positive - negative) / 2, variance, settings)
    const statistic = settings.alternative === "two-sided" ? Math.min(positive, negative) : positive
    return { n, dropped, ...settings, zeros: n - count, positive, negative, statistic, pValue: p }
  }
})

export const kruskalWallis = statistic("kruskalWallis", { value: "number", group: "category" },
  () => ({ n, dropped, data: { value, group } }): KruskalWallisResult => {
    const ranked = ranks(value)
    const groups = groupsOf(ranked.ranks, group)
    const df = groups.size - 1
    const correction = 1 - tieAdjustment(ranked.ties) / (n ** 3 - n)
    if (correction <= 0) fail("ConstantSample", "Kruskal–Wallis requires variation")
    let ss = 0
    for (const ranks of groups.values()) {
      const mean = sum(ranks.length, i => ranks[i]!) / ranks.length
      ss += ranks.length * (mean - (n + 1) / 2) ** 2
    }
    const statistic = 12 * ss / (n * (n + 1) * correction)
    return { n, dropped, df, statistic, pValue: result(gammaRatio(df / 2, statistic / 2, true), "Kruskal–Wallis p-value") }
  },
)
