// TypeScript needs a public path to name inferred types in consumers' .d.ts files.
// Keep these re-exports type-only so Frame remains the single query API.
export type * from "./api.ts"
export type { Query } from "./internal/query.ts"
export type { ExprValue } from "./expr.ts"
export type { Literal } from "./internal/expression.ts"
export type { LagWindow, NamedFilter, WholePartitionWindow } from "./frame.ts"

export { decodedStream, external } from "./source.ts"
export { type ColumnSchemas, type RequiredColumns, extendFloat64, type RowExpressionScope, rowExpressionScope, selectFloat64 } from "./frame.ts"
export { histogram } from "./agg.ts"
export { expressionNode, type HistogramOptions, type MomentSpec, type QuantileSpec, type ScalarNode } from "./internal/expression.ts"
export type { Address, ExternalSource, IndexAtom, MaterializedPlan, Operation, Output, Plan, ScopedColumns, SeriesPlan, StoredTable } from "./internal/plan.ts"
export { validateAddress } from "./internal/address.ts"
export { validateDropDuplicates } from "./internal/distinct.ts"
export { floatUnits, fromUnits, interpolateFinite, nearestRankIndex } from "./internal/numeric.ts"
export { Float64Moments, validateMoment } from "./internal/moments.ts"
export { validateJoin } from "./internal/join.ts"
export { validateMembership } from "./internal/membership.ts"
