import { MutableHashSet } from "effect"
import { DataViolation, InvalidPlan } from "../errors.ts"
import type { AggregateNode, HistogramOptions, Ordered, QuantileSpec } from "./expression.ts"
import { floatUnits, fromUnits, interpolateFinite, nearestRankIndex } from "./numeric.ts"
import { ExactMoments, Float64Moments, validateMoment } from "./moments.ts"
import { addExact, compareExact, divExact, type Exact, floorExact, isRational, mulExact, subExact } from "./rational.ts"
import { compareExactNumeric, compileRowNode } from "./scalar.ts"

export interface Accumulator<Input = object, Result = unknown> {
  add(value: Input): void
  finish(): Result
}

type ReadValue<A = unknown> = (row: object) => A

export function compileAggregate(node: AggregateNode, scope: symbol, exact = false): () => Accumulator {
  if (node.operator === "count") return () => count()
  const read = compileRowNode(node.value, scope, exact)
  switch (node.operator) {
    case "countWhere": return () => count(read)
    case "nUnique": {
      if (typeof node.includeNull !== "boolean") throw new InvalidPlan({ message: "nUnique includeNull must be boolean" })
      return () => nUnique(read, node.includeNull)
    }
    case "share": {
      const divide = exact ? divExact : (matched: number, known: number) => matched / known
      return () => share(read, divide)
    }
    case "sum":
    case "mean": {
      const reduce = exact ? sumOrMeanExact : sumOrMean
      const operation = node.operator
      return () => reduce(read, operation)
    }
    case "min":
    case "max": {
      const direction = node.operator
      return exact
        ? () => extremum(read as ReadValue<Exact | Ordered | null>, exactExtrema[direction], direction)
        : () => extremum(read as ReadValue<Ordered | null>, primitiveExtrema[direction], direction)
    }
    case "weightedMean": {
      const weight = compileRowNode(node.weight, scope, exact)
      const reduce = exact ? weightedMeanExact : weightedMean
      return () => reduce(read, weight)
    }
    case "variance":
    case "stdDev":
    case "covariance":
    case "correlation": {
      validateMoment(node)
      const other = "other" in node ? compileRowNode(node.other, scope, exact) : undefined
      return () => {
        const totals = exact ? new ExactMoments() : new Float64Moments()
        return {
          add(row) {
            const x = read(row), y = other?.(row)
            if (x == null || (other && y == null)) return
            if (totals instanceof ExactMoments && (typeof x === "number" || isRational(x)) &&
              (y === undefined || typeof y === "number" || isRational(y))) {
              requireFiniteExact(x, node.operator)
              if (y !== undefined) requireFiniteExact(y, node.operator)
              totals.add(x, y)
              return
            }
            if (typeof x !== "number" || !Number.isFinite(x) ||
              (y !== undefined && (typeof y !== "number" || !Number.isFinite(y)))) throw nonFiniteInput(node.operator)
            totals.add(x, y)
          },
          finish: () => totals.finish(node),
        }
      }
    }
    case "quantile": return exact
      ? compileExactQuantile(node, read as ReadValue<Exact | null>)
      : compileQuantile(node, read as ReadValue<number | null>)
    case "histogram": return compileHistogram(node, read)
  }
}

const primitiveExtrema = {
  min: (candidate: Ordered, best: Ordered) => candidate < best,
  max: (candidate: Ordered, best: Ordered) => candidate > best,
}

const exactExtrema = {
  min: (candidate: Exact | Ordered, best: Exact | Ordered) => compareExactOrdered(candidate, best) < 0,
  max: (candidate: Exact | Ordered, best: Exact | Ordered) => compareExactOrdered(candidate, best) > 0,
}

interface QuantileArithmetic<A extends Exact> {
  readonly extrema: Record<"min" | "max", (candidate: A, best: A) => boolean>
  readonly compare: (a: A, b: A) => number
  readonly position: (p: number, count: number) => A
  readonly nearest: (count: number, p: number) => number
  readonly floor: (position: A) => number
  readonly interpolate: (a: A, b: A, position: A, lower: number) => A
}

const floatQuantile: QuantileArithmetic<number> = {
  extrema: primitiveExtrema,
  compare: comparePrimitive,
  position: (p, count) => p * count,
  nearest: nearestRankIndex,
  floor: Math.floor,
  interpolate: (a, b, position, lower) => interpolateFinite(a, b, position - lower),
}

const rationalQuantile: QuantileArithmetic<Exact> = {
  extrema: exactExtrema,
  compare: compareExact,
  position: mulExact,
  nearest: (count, p) => {
    const position = mulExact(count, p)
    const lower = Number(floorExact(position))
    return position === lower ? lower - 1 : lower
  },
  floor: position => Number(floorExact(position)),
  interpolate: (a, b, position, lower) => addExact(a, mulExact(subExact(b, a), subExact(position, lower))),
}

export function compileQuantile<Input>(spec: QuantileSpec, read: (item: Input) => number | null):
  () => Accumulator<Input, number | null> {
  return compileQuantileWith(spec, read, floatQuantile)
}

export function compileExactQuantile<Input>(spec: QuantileSpec, read: (item: Input) => Exact | null):
  () => Accumulator<Input, Exact | null> {
  return compileQuantileWith(spec, read, rationalQuantile)
}

function compileQuantileWith<Input, A extends Exact>(
  { p, method, empty }: QuantileSpec,
  read: (item: Input) => A | null,
  arithmetic: QuantileArithmetic<A>,
): () => Accumulator<Input, A | null> {
  if (!Number.isFinite(p) || p < 0 || p > 1) {
    throw new InvalidPlan({ message: "quantile p must be a finite number between 0 and 1" })
  }
  if (method !== "nearestRank" && method !== "linear") {
    throw new InvalidPlan({ message: "quantile method must be nearestRank or linear" })
  }
  if (empty !== "null") throw new InvalidPlan({ message: 'quantile empty must be "null"' })
  if (p === 0) return () => extremum(read, arithmetic.extrema.min, "quantile")
  if (p === 1) return () => extremum(read, arithmetic.extrema.max, "quantile")
  return () => quantile(read, p, method, arithmetic)
}

function compileHistogram({ breaks, closed, tails }: HistogramOptions, read: ReadValue): () => Accumulator {
  if (closed !== "left") throw new InvalidPlan({ message: 'histogram closed must be "left"' })
  if (tails !== "keep") throw new InvalidPlan({ message: 'histogram tails must be "keep"' })
  if (!Array.isArray(breaks) || breaks.length === 0) {
    throw new InvalidPlan({ message: "histogram requires at least one break" })
  }
  let previous = -Infinity
  for (const boundary of breaks) {
    if (!Number.isFinite(boundary) || boundary <= previous) {
      throw new InvalidPlan({ message: "histogram breaks must be finite and strictly increasing" })
    }
    previous = boundary
  }

  return () => {
    const counts = Array<number>(breaks.length + 1).fill(0)
    return {
      add(row) {
        const sample = read(row)
        if (sample === null) return
        if (typeof sample === "number") {
          if (!Number.isFinite(sample)) throw nonFiniteInput("histogram")
        } else if (!isRational(sample)) {
          throw new DataViolation({ rule: "non-numeric-aggregate-input", message: "histogram requires numeric values or null" })
        }
        let lo = 0
        let hi = breaks.length
        while (lo < hi) {
          const mid = lo + Math.floor((hi - lo) / 2)
          const boundary = breaks[mid]!
          const below = typeof sample === "number" ? sample < boundary : compareExact(sample, boundary) < 0
          // A value on the boundary belongs to the next bin.
          if (below) hi = mid
          else lo = mid + 1
        }
        counts[lo] = incrementCount(counts[lo]!)
      },
      finish: () => Object.freeze(counts),
    }
  }
}

function incrementCount(n: number): number {
  if (n === Number.MAX_SAFE_INTEGER) {
    throw new DataViolation({ rule: "unsafe-count", message: "Aggregate count exceeds the safe integer range" })
  }
  return n + 1
}

function count(predicate?: ReadValue): Accumulator {
  let n = 0
  return {
    add(row) {
      if (!predicate || predicate(row) === true) n = incrementCount(n)
    },
    finish: () => n,
  }
}

function nUnique(read: ReadValue, includeNull: boolean): Accumulator {
  // Effect's set compares exact fractions by value.
  const seen = MutableHashSet.empty<unknown>()
  return {
    add(row) {
      const value = read(row)
      if (value == null) {
        if (includeNull) MutableHashSet.add(seen, null)
      } else {
        if (typeof value !== "string" && typeof value !== "boolean" && typeof value !== "number" && typeof value !== "bigint" && !isRational(value)) {
          throw new DataViolation({ rule: "non-scalar-aggregate-input", message: "nUnique requires scalar values" })
        }
        MutableHashSet.add(seen, value)
      }
    },
    finish: () => MutableHashSet.size(seen),
  }
}

function share(predicate: ReadValue, divide: (matched: number, known: number) => Exact): Accumulator {
  let known = 0
  let matched = 0
  return {
    add(row) {
      const value = predicate(row)
      if (value !== true && value !== false) return
      known = incrementCount(known)
      if (value) matched++
    },
    finish: () => known === 0 ? null : divide(matched, known),
  }
}

function nonFiniteInput(operation: string): DataViolation {
  return new DataViolation({ rule: "non-finite-aggregate-input", message: `${operation} requires finite numbers` })
}

function finiteUnits(value: number, operation: string): bigint {
  if (!Number.isFinite(value)) throw nonFiniteInput(operation)
  return floatUnits(value)
}

function sumOrMean(read: ReadValue, operation: "sum" | "mean"): Accumulator {
  let total: bigint | undefined
  let count = 0
  return {
    add(row) {
      const value = read(row) as number | null | undefined
      if (value == null) return
      total = (total ?? 0n) + finiteUnits(value, operation)
      if (operation === "mean") count = incrementCount(count)
    },
    finish: () => total === undefined ? null : fromUnits(total, operation === "mean" ? BigInt(count) : 1n),
  }
}

function requireFiniteExact(value: Exact, operation: string): void {
  if (typeof value === "number" && !Number.isFinite(value)) throw nonFiniteInput(operation)
}

function sumOrMeanExact(read: ReadValue, operation: "sum" | "mean"): Accumulator {
  let total: Exact | null = null
  let count = 0
  return {
    add(row) {
      const value = read(row) as Exact | null | undefined
      if (value == null) return
      requireFiniteExact(value, operation)
      total = addExact(total ?? 0, value)
      if (operation === "mean") count = incrementCount(count)
    },
    finish: () => total === null || operation === "sum" ? total : divExact(total, count),
  }
}

function comparePrimitive(a: Ordered, b: Ordered): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function compareExactOrdered(a: Exact | Ordered, b: Exact | Ordered): number {
  if (isRational(a) || isRational(b)) return compareExactNumeric(a, b)!
  return comparePrimitive(a, b)
}

function ordered<A extends Ordered | Exact>(value: A, operation: string): A {
  if (Number.isNaN(value)) {
    throw new DataViolation({ rule: "unordered-aggregate-input", message: `NaN cannot be used in ${operation}` })
  }
  return value
}

function extremum<Input, A extends Ordered | Exact>(
  read: (item: Input) => A | null,
  prefers: (candidate: A, best: A) => boolean,
  operation: "min" | "max" | "quantile",
): Accumulator<Input, A | null> {
  let best: A | null = null
  return {
    add(item) {
      const value = read(item)
      if (value == null) return
      const candidate = ordered(value, operation)
      if (best === null || prefers(candidate, best)) best = candidate
    },
    finish: () => best,
  }
}

function weightedMean(read: ReadValue, weight: ReadValue): Accumulator {
  let weightedTotal = 0n
  let totalWeight = 0n
  return {
    add(row) {
      const value = read(row) as number | null | undefined
      if (value == null) return
      const factor = weight(row) as number | null | undefined
      if (factor == null || factor === 0) return
      if (factor < 0) throw negativeWeight()
      const weightUnits = finiteUnits(factor, "weightedMean")
      weightedTotal += finiteUnits(value, "weightedMean") * weightUnits
      totalWeight += weightUnits
    },
    finish: () => totalWeight === 0n ? null : fromUnits(weightedTotal, totalWeight),
  }
}

function negativeWeight(): DataViolation {
  return new DataViolation({ rule: "negative-weight", message: "weightedMean weight must not be negative" })
}

function weightedMeanExact(read: ReadValue, weight: ReadValue): Accumulator {
  let weightedTotal: Exact = 0
  let totalWeight: Exact = 0
  return {
    add(row) {
      const value = read(row) as Exact | null | undefined
      if (value == null) return
      const factor = weight(row) as Exact | null | undefined
      if (factor == null || factor === 0) return
      if (typeof factor === "number" ? factor < 0 : factor.n < 0n) throw negativeWeight()
      requireFiniteExact(factor, "weightedMean")
      requireFiniteExact(value, "weightedMean")
      weightedTotal = addExact(weightedTotal, mulExact(value, factor))
      totalWeight = addExact(totalWeight, factor)
    },
    finish: () => totalWeight === 0 ? null : divExact(weightedTotal, totalWeight),
  }
}

function quantile<Input, A extends Exact>(
  read: (item: Input) => A | null, p: number, method: QuantileSpec["method"], arithmetic: QuantileArithmetic<A>,
): Accumulator<Input, A | null> {
  const values: Array<A> = []
  return {
    add(item) {
      const value = read(item)
      if (value != null) values.push(ordered(value, "quantile"))
    },
    finish() {
      if (values.length <= 1) return values[0] ?? null
      values.sort(arithmetic.compare)
      if (method === "nearestRank") return values[arithmetic.nearest(values.length, p)]!
      const index = arithmetic.position(p, values.length - 1)
      const lower = arithmetic.floor(index)
      const a = values[lower]!
      if (index === lower) return a
      const b = values[lower + 1]!
      if (a === b) return a
      if (a === -Infinity && b === Infinity) {
        throw new DataViolation({ rule: "indeterminate-quantile", message: "Cannot interpolate from -Infinity to Infinity" })
      }
      if (a === -Infinity) return a
      if (b === Infinity) return b
      return arithmetic.interpolate(a, b, index, lower)
    },
  }
}
