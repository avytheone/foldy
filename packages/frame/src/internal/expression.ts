export const expressionNode = Symbol("Frame expression")

export type Ordered = number | bigint | string
export type Literal = Ordered | boolean | null

export type FieldNode = {
  readonly _tag: "Field"
  readonly scope: symbol
  readonly key: string
  readonly parent: FieldNode | undefined
}

export type BinaryOperator = "eq" | "gt" | "gte" | "lt" | "lte" | "and" | "or"
  | "add" | "sub" | "mul" | "div" | "ratio" | "fillNull"
export type UnaryOperator = "isNull" | "isNotNull" | "toFloat64" | "asString" | "exp" | "log" | "sqrt"
  | "trim" | "upper" | "lower" | "abs"

export type QuantileMethod = "nearestRank" | "linear"
export interface QuantileSpec {
  readonly p: number
  readonly method: QuantileMethod
  readonly empty: "null"
}

export interface HistogramOptions {
  readonly breaks: readonly number[]
  readonly closed: "left"
  readonly tails: "keep"
}

export type MomentSpec =
  | { readonly operator: "variance" | "stdDev"; readonly value: ScalarNode; readonly ddof: number }
  | { readonly operator: "covariance"; readonly value: ScalarNode; readonly other: ScalarNode; readonly ddof: number }
  | { readonly operator: "correlation"; readonly value: ScalarNode; readonly other: ScalarNode }

export type AggregateNode = { readonly _tag: "Aggregate" } & (
  | MomentSpec
  | { readonly operator: "count" }
  | { readonly operator: "countWhere" | "share" | "sum" | "mean" | "min" | "max"; readonly value: ScalarNode }
  | { readonly operator: "nUnique"; readonly value: ScalarNode; readonly includeNull: boolean }
  | { readonly operator: "weightedMean"; readonly value: ScalarNode; readonly weight: ScalarNode }
  | ({ readonly operator: "quantile"; readonly value: ScalarNode } & QuantileSpec)
  | ({ readonly operator: "histogram"; readonly value: ScalarNode } & HistogramOptions)
)

export type WindowNode = { readonly _tag: "Window"; readonly owner: symbol } & (
  | { readonly operator: "lag" | "lead"; readonly value: ScalarNode; readonly offset: number }
  | { readonly operator: "forwardFill" | "backwardFill"; readonly value: ScalarNode }
  | { readonly operator: "rowNumber" }
  | { readonly operator: "max"; readonly value: ScalarNode }
)

export type ScalarNode = FieldNode | AggregateNode | WindowNode
  | { readonly _tag: "Time"; readonly operator: "parseDate" | "parseInstant"; readonly onInvalid: "fail" | "null"; readonly value: ScalarNode }
  | { readonly _tag: "Time"; readonly operator: "localDate"; readonly timeZone: string; readonly value: ScalarNode }
  | { readonly _tag: "Literal"; readonly value: Literal }
  | { readonly _tag: "IsIn"; readonly value: ScalarNode; readonly values: ReadonlyArray<Exclude<Literal, null>> }
  | {
    readonly _tag: "Unary"
    readonly operator: UnaryOperator
    readonly value: ScalarNode
  }
  | {
    readonly _tag: "Binary"
    readonly operator: BinaryOperator
    readonly left: ScalarNode
    readonly right: ScalarNode
  }
  | {
    readonly _tag: "IfElse"
    readonly when: ScalarNode
    readonly then: ScalarNode
    readonly otherwise: ScalarNode
  }
