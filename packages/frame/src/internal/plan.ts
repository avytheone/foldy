import type { Effect, SchemaAST, Stream } from "effect"
import type { ExpiredMaterialization } from "../errors.ts"
import type { Expr, ExprPhase, SortKey } from "../expr.ts"
import type { Literal } from "./expression.ts"

export type Columns<P extends ExprPhase = "row"> = ReadonlyArray<readonly [name: string, expression: Expr<unknown, P>]>

export interface ScopedColumns<V = unknown, N extends string = string> {
  readonly scope: symbol
  readonly entries: ReadonlyArray<readonly [name: N, expression: Expr<V>]>
}

export type Float64Extension<N extends string = string> =
  | { readonly _tag: "Extend"; readonly bindings: ScopedColumns<number | null | undefined>; readonly columns: ScopedColumns<number, N> }
  | { readonly _tag: "Invalid"; readonly message: string }

export type Float64Projection = Float64Extension | { readonly _tag: "Select"; readonly columns: ScopedColumns }

export type ColumnNames = ReadonlySet<string> | undefined
export type JoinCardinality = "one-to-one" | "one-to-many" | "many-to-one" | "many-to-many"
export interface ArithmeticOptions {
  readonly mode: "exact-rational"
  readonly inputs: "binary64-exact"
}

export interface JoinOptions {
  readonly on: ReadonlyArray<string>
  readonly how: "left" | "inner" | "semi" | "anti"
  readonly cardinality: JoinCardinality
}

export interface DropDuplicatesOptions {
  readonly by: ReadonlyArray<string>
  readonly keep: "first" | "last" | "none"
}

export interface PivotOptions {
  readonly index: ReadonlyArray<string>
  readonly columns: string
  readonly values: string
  readonly levels: ReadonlyArray<string>
  readonly fill: Literal
}

export interface UnpivotOptions {
  readonly columns: ReadonlyArray<string>
  readonly namesTo: string
  readonly valuesTo: string
}

export interface DiffOptions {
  readonly key: ReadonlyArray<string>
  readonly compare: ReadonlyArray<string>
}

export interface StoredTable {
  readonly rows: ReadonlyArray<object>
  readonly columns: ColumnNames
  readonly declaredColumns: ColumnNames
}

export interface WindowOperation {
  readonly _tag: "Window"
  readonly owner: symbol
  readonly partitionBy: ReadonlyArray<Expr<Literal>>
  /** A null order denotes the whole partition. Ordered operations need at least one key. */
  readonly orderBy: ReadonlyArray<SortKey> | null
  readonly columns: Columns
}

export type Operation =
  | { readonly _tag: "Filter"; readonly predicate: Expr<boolean | null>; readonly name?: string | undefined }
  | { readonly _tag: "RequireValues"; readonly fields: ReadonlyArray<string> }
  | { readonly _tag: "Select" | "Derive"; readonly columns: Columns }
  | { readonly _tag: "OrderBy"; readonly keys: ReadonlyArray<SortKey> }
  | { readonly _tag: "Summarize"; readonly keys: Columns | null; readonly columns: Columns<"group"> }
  | WindowOperation
  | { readonly _tag: "Limit"; readonly rows: number }

export interface ExternalSource {
  readonly kind: string
  readonly location: string
  readonly columns: ReadonlyArray<string>
}

export type IndexAtom = string | number | boolean | bigint
export type Address =
  | { readonly _tag: "Slice"; readonly start: number; readonly end: number | undefined }
  | { readonly _tag: "TakeAt"; readonly positions: ReadonlyArray<number> }
  | { readonly _tag: "Loc"; readonly fields: ReadonlyArray<string>; readonly keys: ReadonlyArray<ReadonlyArray<IndexAtom>> }

/** Each step points to its input. Scope ties a column reference to the correct result. */
export type Plan<E, R> = { readonly scope: symbol; readonly exact?: boolean | undefined } & (
  | { readonly _tag: "Rows"; readonly origin?: "fromRows" | "fromEffect"; readonly read: Effect.Effect<ReadonlyArray<object>, E, R>; readonly schema?: SchemaAST.AST | undefined }
  | { readonly _tag: "Stream"; readonly rows: Stream.Stream<object, E, R>; readonly schema?: SchemaAST.AST | undefined }
  | { readonly _tag: "External"; readonly source: ExternalSource }
  | { readonly _tag: "Join"; readonly left: Plan<E, R>; readonly right: Plan<E, R>; readonly options: JoinOptions }
  | (Address & { readonly input: Plan<E, R> })
  | { readonly _tag: "Concat"; readonly inputs: ReadonlyArray<Plan<E, R>> }
  | { readonly _tag: "Pivot"; readonly input: Plan<E, R>; readonly options: PivotOptions }
  | { readonly _tag: "Unpivot"; readonly input: Plan<E, R>; readonly options: UnpivotOptions }
  | { readonly _tag: "Distinct"; readonly input: Plan<E, R>; readonly fields: ReadonlyArray<string> }
  | { readonly _tag: "DropDuplicates"; readonly input: Plan<E, R>; readonly options: DropDuplicatesOptions }
  | { readonly _tag: "Diff"; readonly before: Plan<E, R>; readonly after: Plan<E, R>; readonly options: DiffOptions }
  | { readonly _tag: "Arithmetic"; readonly input: Plan<E, R>; readonly options: ArithmeticOptions }
  | { readonly _tag: "Float64Projection"; readonly input: Plan<E, R>; readonly projection: Float64Projection }
  | { readonly _tag: "Materialized"; readonly columns: ColumnNames; readonly open: Effect.Effect<StoredTable, ExpiredMaterialization> }
  | { readonly _tag: "GroupBy"; readonly input: Plan<E, R>; readonly keys: Columns }
  | { readonly _tag: "Step"; readonly input: Plan<E, R>; readonly operation: Operation }
)

export type MaterializedPlan = Extract<Plan<never, never>, { _tag: "Materialized" }>

export type SeriesPlan<A, E, R> =
  | { readonly _tag: "Values"; readonly values: ReadonlyArray<A> }
  | { readonly _tag: "Column"; readonly input: Plan<E, R>; readonly expression: Expr<A> }

export type Output =
  | { readonly _tag: "Preview"; readonly rows: number }
  | { readonly _tag: "Collect"; readonly maxRows: number | undefined }
