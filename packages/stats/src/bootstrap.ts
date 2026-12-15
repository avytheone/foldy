import { floatUnits, fromUnits, interpolateFinite } from "@foldy/frame/adapter"
import { Effect } from "effect"
import { dual } from "effect/Function"
import { StatsError } from "./error.ts"

export interface BootstrapMeanOptions<Row extends object> {
  readonly value: (row: Row) => number
  readonly clusterBy: (row: Row) => string | number
  readonly sampling?: {
    readonly unit?: "cluster"
    readonly order?: "first-appearance"
    readonly count?: number
    readonly replacement?: true
    readonly weight?: "per-row"
  }
  readonly resamples?: number
  readonly random?: {
    readonly algorithm?: "xorshift32-13-17-5"
    readonly seed?: number
    readonly integerSampling?: "reject-then-modulo"
  }
  readonly interval?: {
    readonly method?: "percentile"
    readonly confidence?: number
    readonly quantile?: "linear"
  }
}

export interface BootstrapMeanResult {
  readonly mean: number
  readonly lower: number
  readonly upper: number
}

const uint32Max = 0xffff_ffff
const batchSize = 4096
const issue = (message: string) => new StatsError({ message })

// Keep the exact Float64 sum for each cluster. Round only after division,
// as Agg.mean does, even if large positive and negative values cancel.
type Total = { sum: bigint; count: number }

// Partition in place, retaining cancellation points even when computing percentiles
// of a large number of resamples. Everything before `start` is already excluded.
const selectRank = Effect.fnUntraced(function*(values: number[], start: number, rank: number) {
  let remaining = batchSize
  let end = values.length - 1
  while (start < end) {
    const pivot = values[start + Math.floor((end - start) / 2)]!
    let low = start
    let high = end
    let i = start
    while (i <= high) {
      if (--remaining === 0) {
        remaining = batchSize
        yield* Effect.yieldNow
      }
      const value = values[i]!
      if (value < pivot) {
        values[i++] = values[low]!
        values[low++] = value
      } else if (value > pivot) {
        values[i] = values[high]!
        values[high--] = value
      } else {
        i++
      }
    }
    if (rank < low) end = low - 1
    else if (rank > high) start = high + 1
    else return pivot
  }
  return values[rank]!
})

const quantile = Effect.fnUntraced(function*(values: number[], p: number, start: number) {
  const index = (values.length - 1) * p
  const rank = Math.floor(index)
  const fraction = index - rank
  const lower = yield* selectRank(values, start, rank)
  if (fraction === 0) return lower
  const upper = yield* selectRank(values, rank + 1, rank + 1)
  return interpolateFinite(lower, upper, fraction)
})

/** Bootstrap a row-weighted mean by drawing whole clusters with replacement. */
export const bootstrapMean: {
  <Row extends object>(options: BootstrapMeanOptions<Row>): (rows: readonly Row[]) => Effect.Effect<BootstrapMeanResult, StatsError>
  <Row extends object>(rows: readonly Row[], options: BootstrapMeanOptions<Row>): Effect.Effect<BootstrapMeanResult, StatsError>
} = dual(2, Effect.fn("Stats.bootstrapMean")(function*<Row extends object>(
  rows: readonly Row[], options: BootstrapMeanOptions<Row>,
): Effect.fn.Return<BootstrapMeanResult, StatsError> {
  if (!Array.isArray(rows) || rows.length === 0) return yield* issue("bootstrapMean requires a nonempty array of rows")
  if (typeof options?.value !== "function" || typeof options.clusterBy !== "function") {
    return yield* issue("bootstrapMean requires value and clusterBy selectors")
  }
  const { value, clusterBy, sampling = {}, resamples = 5000, random = {}, interval = {} } = options
  if (
    typeof sampling !== "object" || sampling === null || Array.isArray(sampling) ||
    typeof random !== "object" || random === null || Array.isArray(random) ||
    typeof interval !== "object" || interval === null || Array.isArray(interval)
  ) {
    return yield* issue("bootstrapMean sampling, random and interval must be option objects")
  }
  const { unit = "cluster", order = "first-appearance", count, replacement = true, weight = "per-row" } = sampling
  if (unit !== "cluster" || order !== "first-appearance" || replacement !== true || weight !== "per-row") {
    return yield* issue("bootstrapMean supports first-appearance cluster sampling with replacement and per-row weighting")
  }
  if (count !== undefined && (!Number.isSafeInteger(count) || count < 1)) {
    return yield* issue("bootstrapMean sampling.count must be a positive safe integer")
  }
  if (!Number.isInteger(resamples) || resamples < 1 || resamples > uint32Max) {
    return yield* issue("bootstrapMean resamples must be an integer from 1 to 4294967295")
  }
  const { algorithm = "xorshift32-13-17-5", seed = 1, integerSampling = "reject-then-modulo" } = random
  if (algorithm !== "xorshift32-13-17-5" || integerSampling !== "reject-then-modulo") {
    return yield* issue("bootstrapMean supports only xorshift32-13-17-5 with reject-then-modulo integer sampling")
  }
  if (!Number.isInteger(seed) || seed < 1 || seed > uint32Max) {
    return yield* issue("bootstrapMean random.seed must be a nonzero unsigned 32-bit integer")
  }
  const { method = "percentile", confidence = 0.95, quantile: interpolation = "linear" } = interval
  if (method !== "percentile" || interpolation !== "linear") {
    return yield* issue("bootstrapMean supports only percentile intervals with linear quantiles")
  }
  if (typeof confidence !== "number" || !(confidence > 0 && confidence < 1)) {
    return yield* issue("bootstrapMean interval.confidence must be a number strictly between 0 and 1")
  }

  const byKey = new Map<string | number, Total>()
  const clusters: Total[] = []
  for (let i = 0; i < rows.length; i++) {
    if (i !== 0 && i % batchSize === 0) yield* Effect.yieldNow
    const row = rows[i]
    if (typeof row !== "object" || row === null || Array.isArray(row)) {
      return yield* issue(`bootstrapMean row ${i + 1} must be a record`)
    }
    let x: number
    let key: string | number
    try {
      x = value(row)
      key = clusterBy(row)
    } catch (cause) {
      return yield* new StatsError({ message: `bootstrapMean selector failed at row ${i + 1}`, cause })
    }
    if (!Number.isFinite(x)) return yield* issue(`bootstrapMean value at row ${i + 1} must be a finite number`)
    if (typeof key !== "string" && !Number.isFinite(key)) {
      return yield* issue(`bootstrapMean cluster key at row ${i + 1} must be a string or a finite number`)
    }
    let cluster = byKey.get(key)
    if (cluster === undefined) {
      cluster = { sum: floatUnits(x), count: 1 }
      byKey.set(key, cluster)
      clusters.push(cluster)
    } else {
      cluster.sum += floatUnits(x)
      cluster.count++
    }
  }

  let observedSum = 0n
  let largestCluster = 0
  for (let i = 0; i < clusters.length; i++) {
    if (i !== 0 && i % batchSize === 0) yield* Effect.yieldNow
    const cluster = clusters[i]!
    observedSum += cluster.sum
    if (cluster.count > largestCluster) largestCluster = cluster.count
  }
  const draws = count ?? clusters.length
  if (draws > Math.floor(Number.MAX_SAFE_INTEGER / largestCluster)) {
    return yield* issue("bootstrapMean sampling.count can produce more than Number.MAX_SAFE_INTEGER sampled rows")
  }

  // A nonzero xorshift32 state visits [1, 2^32 - 1], not [0, 2^32 - 1].
  const limit = uint32Max - uint32Max % clusters.length
  const distribution: number[] = []
  let state = seed
  let remaining = batchSize
  for (let replicate = 0; replicate < resamples; replicate++) {
    let drawn = 0
    let sum = 0n
    let sampledRows = 0
    while (drawn < draws) {
      if (--remaining === 0) {
        remaining = batchSize
        yield* Effect.yieldNow
      }
      state ^= state << 13
      state ^= state >>> 17
      state = (state ^ (state << 5)) >>> 0
      if (state > limit) continue
      const cluster = clusters[state % clusters.length]!
      sum += cluster.sum
      sampledRows += cluster.count
      drawn++
    }
    distribution.push(fromUnits(sum, BigInt(sampledRows)))
  }

  const tail = (1 - confidence) / 2
  const lower = yield* quantile(distribution, tail, 0)
  const upper = yield* quantile(distribution, 1 - tail, Math.floor(tail * (resamples - 1)))
  return { mean: fromUnits(observedSum, BigInt(rows.length)), lower, upper }
}))
