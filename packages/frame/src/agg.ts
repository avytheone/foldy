import { type Expr, makeExpr } from "./expr.ts"
import { expressionNode, type HistogramOptions, type Literal, type Ordered, type QuantileMethod } from "./internal/expression.ts"

type Numeric = number | null
type Measurement = Numeric | undefined
type Predicate = boolean | null | undefined

export interface QuantileOptions {
  readonly method: QuantileMethod
  readonly empty?: "null"
}

export interface VarianceOptions {
  /** Divide by n - ddof. Defaults to 1 (sample). Use 0 for a population. */
  readonly ddof?: number
}

export function histogram(value: Expr<Numeric>, { breaks, closed, tails }: HistogramOptions): Expr<readonly number[], "group"> {
  return makeExpr({
    _tag: "Aggregate",
    operator: "histogram",
    value: value[expressionNode],
    breaks: Array.isArray(breaks) ? [...breaks] : breaks,
    closed,
    tails,
  })
}

/** Count all rows, even those with missing values. */
export function count(): Expr<number, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "count" })
}

/** Count true results, skipping false and unknown results. */
export function countWhere(predicate: Expr<Predicate>): Expr<number, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "countWhere", value: predicate[expressionNode] })
}

/** Count distinct scalars. Set `includeNull` to count all missing values as one extra category. */
export function nUnique(
  value: Expr<Literal | undefined>, { includeNull = false }: { readonly includeNull?: boolean } = {},
): Expr<number, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "nUnique", value: value[expressionNode], includeNull })
}

/** Divide true results by the number of known answers. No known answers gives null. */
export function share(predicate: Expr<Predicate>): Expr<Numeric, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "share", value: predicate[expressionNode] })
}

/** Sum finite values, skipping nulls. Returns null when no values are known. */
export function sum(value: Expr<Measurement>): Expr<Numeric, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "sum", value: value[expressionNode] })
}

/** Average finite values, including zero and skipping nulls. An empty set gives null. */
export function mean(value: Expr<Measurement>): Expr<Numeric, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "mean", value: value[expressionNode] })
}

/** Variance of the known values. Returns null when n <= ddof. */
export function variance(value: Expr<Measurement>, { ddof = 1 }: VarianceOptions = {}): Expr<Numeric, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "variance", value: value[expressionNode], ddof })
}

/** Standard deviation in the original units. Returns null when n <= ddof. */
export function stdDev(value: Expr<Measurement>, { ddof = 1 }: VarianceOptions = {}): Expr<Numeric, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "stdDev", value: value[expressionNode], ddof })
}

/** Covariance of complete pairs. Both means use the same pairs. */
export function covariance(
  x: Expr<Measurement>, y: Expr<Measurement>, { ddof = 1 }: VarianceOptions = {},
): Expr<Numeric, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "covariance", value: x[expressionNode], other: y[expressionNode], ddof })
}

/** Pearson's r over complete pairs. Returns null if either column has zero spread. */
export function correlation(x: Expr<Measurement>, y: Expr<Measurement>): Expr<Numeric, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "correlation", value: x[expressionNode], other: y[expressionNode] })
}

/** Smallest known value or null. NaN is invalid. */
export function min<A extends Ordered | null | undefined>(value: Expr<A>): Expr<Exclude<A, undefined> | null, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "min", value: value[expressionNode] })
}

/** Largest known value or null. NaN is invalid. */
export function max<A extends Ordered | null | undefined>(value: Expr<A>): Expr<Exclude<A, undefined> | null, "group"> {
  return makeExpr({ _tag: "Aggregate", operator: "max", value: value[expressionNode] })
}

/** Average known pairs with nonnegative weights. Return null if no positive weight remains. */
export function weightedMean(value: Expr<Measurement>, options: { readonly weight: Expr<Measurement> }): Expr<Numeric, "group"> {
  return makeExpr({
    _tag: "Aggregate",
    operator: "weightedMean",
    value: value[expressionNode],
    weight: options.weight[expressionNode],
  })
}
