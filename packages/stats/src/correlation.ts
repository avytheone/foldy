import { Frame } from "@foldy/frame"
import { Float64Moments } from "@foldy/frame/adapter"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { calculation, fail, result, type StatsError } from "./error.ts"
import { type Alternative, type ConfidenceInterval, type ConfidenceOptions, confidenceOptions, pValue } from "./internal/inference.ts"
import { checkDdof, pairedMoments, ranks, sum } from "./internal/numbers.ts"
import { columns, type FieldRow, type Measures, type NumericColumns, type WithFields } from "./internal/columns.ts"
import {
  type Analysis, atLeast, checkSampleOptions, pair, readSample, type SampleOptions, type SampleSize, statistic,
} from "./internal/sample.ts"
import { normalCdf, normalQuantile, tCdf } from "./internal/special.ts"

export type CorrelationMethod = "pearson" | "spearman" | "kendall"

export interface CorrelationOptions extends ConfidenceOptions {
  readonly method?: CorrelationMethod
}

export interface Correlation extends SampleSize {
  readonly method: CorrelationMethod
  readonly coefficient: number
  readonly alternative: Alternative
  readonly pValue: number
  readonly inference: "pearson-t" | "spearman-t-approximation" | "kendall-normal-approximation"
  /** Fisher z interval for Pearson's r when n > 3. */
  readonly confidenceInterval: ConfidenceInterval | null
}

function methodOf(method: CorrelationMethod = "pearson") {
  if (method !== "pearson" && method !== "spearman" && method !== "kendall") {
    fail("InvalidArgument", 'Expected "pearson", "spearman" or "kendall"')
  }
  return method
}

function tieCounts(ties: number[]) {
  return {
    pairs: sum(ties.length, i => ties[i]! * (ties[i]! - 1) / 2),
    triples: sum(ties.length, i => ties[i]! * (ties[i]! - 1) * (ties[i]! - 2)),
    variance: sum(ties.length, i => ties[i]! * (ties[i]! - 1) * (2 * ties[i]! + 5)),
  }
}

// Fenwick tree of earlier y ranks. Insert an entire block of equal x's
// only after scoring it; ties in either coordinate contribute zero.
function kendall(x: ReturnType<typeof ranks>, y: ReturnType<typeof ranks>) {
  const n = x.indices.length, m = n * (n - 1)
  const tx = tieCounts(x.ties), ty = tieCounts(y.ties)
  const scale = Math.sqrt((m / 2 - tx.pairs) * (m / 2 - ty.pairs))
  if (scale === 0) return { coefficient: null, z: 0 }
  const tree = new Float64Array(n + 1)
  const count = (index: number) => {
    let count = 0
    for (let k = index; k > 0; k -= k & -k) count += tree[k]!
    return count
  }
  let score = 0
  for (let start = 0; start < n;) {
    let end = start + 1
    while (end < n && x.ranks[x.indices[start]!] === x.ranks[x.indices[end]!]) end++
    for (let i = start; i < end; i++) {
      const r = Math.floor(y.ranks[x.indices[i]!]!)
      score += count(r - 1) - (start - count(r))
    }
    for (let i = start; i < end; i++) {
      for (let k = Math.floor(y.ranks[x.indices[i]!]!); k <= n; k += k & -k) tree[k]!++
    }
    start = end
  }
  const variance = (m * (2 * n + 5) - tx.variance - ty.variance) / 18 + 2 * tx.pairs * ty.pairs / m +
    (n > 2 ? tx.triples * ty.triples / (9 * m * (n - 2)) : 0)
  return { coefficient: score / scale, z: score / Math.sqrt(variance) }
}

export const correlation = statistic("correlation", pair, (options: CorrelationOptions) => {
  const method = methodOf(options.method)
  const { alternative, level, tail } = confidenceOptions(options)
  return ({ n, dropped, data: { x, y } }): Correlation => {
    atLeast(n, 3, "Correlation inference")
    const constant = () => fail("ConstantSample", "Correlation requires variation in both columns")
    if (method === "kendall") {
      const { coefficient, z } = kendall(ranks(x), ranks(y))
      return {
        method, coefficient: coefficient ?? constant(), n, dropped, alternative,
        inference: "kendall-normal-approximation", pValue: pValue(z, alternative, normalCdf),
        confidenceInterval: null,
      }
    }
    const totals = method === "pearson" ? pairedMoments(x, y) : pairedMoments(ranks(x).ranks, ranks(y).ranks)
    const r = totals.correlation() ?? constant()
    const t = r * Math.sqrt((n - 2) / ((1 - r) * (1 + r)))
    let confidenceInterval: ConfidenceInterval | null = null
    if (method === "pearson" && n > 3) {
      const center = Math.atanh(r), width = -normalQuantile(tail) / Math.sqrt(n - 3)
      confidenceInterval = {
        level,
        lower: alternative === "less" ? -1 : Math.tanh(center - width),
        upper: alternative === "greater" ? 1 : Math.tanh(center + width),
      }
    }
    return {
      method, coefficient: r, n, dropped, alternative, confidenceInterval,
      inference: method === "pearson" ? "pearson-t" : "spearman-t-approximation",
      pValue: pValue(t, alternative, x => tCdf(n - 2, x)),
    }
  }
})

export interface MatrixOptions<A extends object, K extends string> extends SampleOptions {
  readonly columns: NumericColumns<A, K>
}
export interface CorrelationMatrixOptions<A extends object, K extends string> extends MatrixOptions<A, K> {
  readonly method?: CorrelationMethod
}
export interface CovarianceMatrixOptions<A extends object, K extends string> extends MatrixOptions<A, K> {
  readonly ddof?: number
}
export interface Matrix<K extends string, V> extends SampleSize {
  readonly columns: readonly K[]
  readonly values: Readonly<Record<K, Readonly<Record<K, V>>>>
}

const matrix = Effect.fnUntraced(function*<K extends string, V>(
  keys: K[], size: SampleSize, cost: number, calculate: (i: number, j: number) => V,
): Effect.fn.Return<Matrix<K, V>, StatsError> {
  const values = Object.create(null) as Record<K, Record<K, V>>
  for (const key of keys) values[key] = Object.create(null)
  let work = 0
  for (let i = 0; i < keys.length; i++) {
    for (let j = i; j < keys.length; j++) {
      if (work >= 65536) { yield* Effect.yieldNow; work = 0 }
      work += cost
      const x = keys[i]!, y = keys[j]!
      values[x][y] = values[y][x] = yield* calculation(() => calculate(i, j))
    }
  }
  return { columns: keys, n: size.n, dropped: size.dropped, values }
})

const crossProducts = Effect.fnUntraced(function*(columns: readonly number[][], n: number) {
  const width = columns.length
  const totals = Float64Moments.pairwise(width)
  // Bound the number of products between interruption points, even when
  // the user supplies a wide table with relatively few observations.
  const batch = Math.max(1, Math.min(4096, Math.floor(131072 / (width * (width + 1)))))
  for (let start = 0; start < n; start += batch) {
    if (start > 0) yield* Effect.yieldNow
    totals.addBatch(columns, start, Math.min(n, start + batch))
  }
  return totals
})

const matrixSample = Effect.fnUntraced(function*<A extends object, E, R, K extends string>(
  input: Frame<A, E, R>, options: WithFields<MatrixOptions<A, K>>,
) {
  const selected = yield* calculation(() => {
    checkSampleOptions(options)
    let keys: K[] = []
    const query = Frame.select(input, fields => {
      const projected = columns(options.columns, fields, "columns")
      keys = projected.map(([key]) => key)
      return Object.fromEntries(projected)
    })
    return { query, keys }
  })
  const spec = Object.fromEntries(selected.keys.map(name => [name, "number" as const])) as Record<K, "number">
  const sample = yield* readSample(selected.query, spec, options)
  return { ...sample, keys: selected.keys }
})

export const correlationMatrix: {
  <A extends object, const K extends string>(options: WithFields<CorrelationMatrixOptions<A, K>>):
    <E, R>(input: Frame<A, E, R>) => Analysis<Matrix<K, number | null>, E, R>
  <const C extends Measures>(options: SampleOptions & { readonly columns: C; readonly method?: CorrelationMethod }):
    <E, R>(input: Frame<FieldRow<C[keyof C]>, E, R>) => Analysis<Matrix<keyof C & string, number | null>, E, R>
  <A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: WithFields<CorrelationMatrixOptions<NoInfer<A>, K>>):
    Analysis<Matrix<K, number | null>, E, R>
} = dual(2, Effect.fn("Stats.correlationMatrix")(function*<A extends object, E, R, K extends string>(
  input: Frame<A, E, R>, options: WithFields<CorrelationMatrixOptions<A, K>>,
): Effect.fn.Return<Matrix<K, number | null>, E | Frame.Failure | StatsError, R | Frame.Executor> {
  const method = yield* calculation(() => methodOf(options?.method))
  const sample = yield* matrixSample(input, options)
  yield* calculation(() => atLeast(sample.n, 2, "correlationMatrix"))
  const { data, keys, n } = sample
  let columns = keys.map(k => data[k])
  if (method !== "pearson") {
    const ranked: ReturnType<typeof ranks>[] = []
    for (const column of columns) {
      if (ranked.length && n >= 4096) yield* Effect.yieldNow
      ranked.push(ranks(column))
    }
    if (method === "kendall") return yield* matrix(keys, sample, n, (i, j) => kendall(ranked[i]!, ranked[j]!).coefficient)
    columns = ranked.map(r => r.ranks)
  }
  const totals = yield* crossProducts(columns, n)
  return yield* matrix(keys, sample, 256, (i, j) => totals.pair(i, j).correlation())
}))

export const covarianceMatrix: {
  <A extends object, const K extends string>(options: WithFields<CovarianceMatrixOptions<A, K>>):
    <E, R>(input: Frame<A, E, R>) => Analysis<Matrix<K, number>, E, R>
  <const C extends Measures>(options: SampleOptions & { readonly columns: C; readonly ddof?: number }):
    <E, R>(input: Frame<FieldRow<C[keyof C]>, E, R>) => Analysis<Matrix<keyof C & string, number>, E, R>
  <A extends object, E, R, const K extends string>(input: Frame<A, E, R>, options: WithFields<CovarianceMatrixOptions<NoInfer<A>, K>>):
    Analysis<Matrix<K, number>, E, R>
} = dual(2, Effect.fn("Stats.covarianceMatrix")(function*<A extends object, E, R, K extends string>(
  input: Frame<A, E, R>, options: WithFields<CovarianceMatrixOptions<A, K>>,
): Effect.fn.Return<Matrix<K, number>, E | Frame.Failure | StatsError, R | Frame.Executor> {
  const ddof = options?.ddof ?? 1
  yield* calculation(() => checkDdof(ddof))
  const sample = yield* matrixSample(input, options)
  yield* calculation(() => atLeast(sample.n, ddof + 1, "covarianceMatrix"))
  const { data, keys, n } = sample
  const totals = yield* crossProducts(keys.map(k => data[k]), n)
  return yield* matrix(keys, sample, 256, (i, j) => result(
    totals.pair(i, j).covariance(ddof)!, `Covariance of ${keys[i]} and ${keys[j]}`,
  ))
}))
