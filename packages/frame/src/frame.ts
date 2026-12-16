import type { Schema } from "effect"
import { dual } from "effect/Function"
import { concat, diff, join } from "./combine.ts"
import { type Merge, type NonEmpty, snapshotNames } from "./internal/options.ts"
import { check, collect, materialize, preview, run, stream, withMaterialized, write } from "./execution.ts"
import { type AnyFrame, type PlanOrTransform, planKey, Query, type Snapshot } from "./internal/query.ts"
import { local } from "./local.ts"
import { type Expr, type ExprPhase, type ExprValue, type Fields, makeExpr, makeFields, type SortKey } from "./expr.ts"
import { explainPlan } from "./internal/explain.ts"
import { expressionNode, type Literal, type Ordered, type WindowNode } from "./internal/expression.ts"
import type { Address, ArithmeticOptions, DropDuplicatesOptions, Float64Extension, Float64Projection, IndexAtom, Operation, Plan, ScopedColumns } from "./internal/plan.ts"
import { pivot, unpivot } from "./reshape.ts"
import { columnSeries, type Series } from "./series.ts"
import { fromEffect, fromRows, fromStream } from "./source.ts"

const filterKey = Symbol("Frame.Filter")

/** A lazy query. A is the result row, E the source errors and R the required source services. */
export type Frame<A extends object, E = never, R = never> = Query<A, null, E, R>

export declare namespace Frame {
  type Materialized<A extends object> = Snapshot<A>
  /** Input row, errors and services before an Executor is requested at run time. */
  type Row<T> = T extends Frame<infer A, unknown, unknown> ? A : never
  type Error<T> = T extends Frame<object, infer E, unknown> ? E : never
  type Services<T> = T extends Frame<object, unknown, infer R> ? R : never
  /** Transform a query while preserving its source errors and services. */
  type Transform<A extends object, B extends object = A> = <E, R>(input: Frame<A, E, R>) => Frame<B, E, R>
}

/** An input and grouping keys awaiting a summary. Call summarize before reading results. */
export type Grouped<A extends object, K extends object, E = never, R = never> = Query<A, K, E, R>

type Projection<P extends ExprPhase = "row"> = {
  readonly [column: string]: Expr<unknown, P>
  readonly [column: symbol]: never
}
type Values<P> = { readonly [K in keyof P]: ExprValue<P[K]> }
type Present<A, K extends keyof A> = Omit<A, K> & { [P in K]-?: NonNullable<A[P]> }
type SameRows = <A extends object, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>
type WithFields<A extends object, E, R, K> = Frame<A, E, R> & ([K] extends [keyof A] ? unknown : never)

export interface RowExpressionScope<A extends object> {
  readonly scope: symbol
  readonly fields: Fields<A>
}

/** Detached row scope for expressions captured by an adapter, independent of any query or executor. */
export function rowExpressionScope<A extends object>(): RowExpressionScope<A> {
  const scope = Symbol()
  return { scope, fields: makeFields<A>(scope) }
}

function float64Projection<B extends object, E, R>(input: Frame<object, E, R>, projection: Float64Projection): Frame<B, E, R> {
  const plan = input[planKey]
  return new Query({ _tag: "Float64Projection", scope: Symbol(), exact: plan.exact, input: plan, projection })
}

/** Selects values using binary64 arithmetic on exposed input cells. */
export function selectFloat64<E, R>(input: Frame<object, E, R>, columns: ScopedColumns):
  Frame<Readonly<Record<string, unknown>>, E, R> {
  return float64Projection(input, { _tag: "Select", columns })
}

/** Evaluates finite binary64 bindings and adds finite, non-overwriting output columns. */
export function extendFloat64<A extends object, E, R, N extends string>(input: Frame<A, E, R>, projection: Float64Extension<N>):
  Frame<A & Readonly<Record<N, number>>, E, R> {
  return float64Projection(input, projection)
}

function append<B extends object, E, R>(input: Plan<E, R>, operation: Operation): Frame<B, E, R> {
  return new Query({ _tag: "Step", scope: Symbol(), exact: input.exact, input, operation })
}

function transform<A extends object, B extends object, E, R>(
  self: Frame<A, E, R>, build: (fields: Fields<A>) => Operation,
): Frame<B, E, R> {
  const plan = self[planKey]
  return append(plan, build(makeFields<A>(plan.scope)))
}

function applyAddress<A extends object, E, R>(source: Frame<A, E, R>, address: Address): Frame<A, E, R> {
  const input = source[planKey]
  return new Query({ ...address, input, scope: Symbol(), exact: input.exact })
}

/** Select a half-open range by position. Negative bounds count from the end. */
const slice: {
  (start: number, end?: number): SameRows
  <A extends object, E, R>(self: Frame<A, E, R>, start: number, end?: number): Frame<A, E, R>
} = dual(args => args[0] instanceof Query, <A extends object, E, R>(self: Frame<A, E, R>, start: number, end?: number) =>
  applyAddress(self, { _tag: "Slice", start, end }))

/** Select zero-based positions in request order, preserving repeats. Negative positions count from the end. */
function takeAt(positions: ReadonlyArray<number>): SameRows
function takeAt<A extends object, E, R>(self: Frame<A, E, R>, positions: ReadonlyArray<number>): Frame<A, E, R>
function takeAt(...args: [ReadonlyArray<number>] | [AnyFrame, ReadonlyArray<number>]): PlanOrTransform {
  const positions = args.length === 1 ? args[0] : args[1]
  const address: Address = { _tag: "TakeAt", positions: Array.isArray(positions) ? Array.from(positions) : positions }
  const apply: SameRows = self => applyAddress(self, address)
  return args.length === 1 ? apply : apply(args[0])
}

type IndexLabel<A, K extends NonEmpty<string>> =
  K extends readonly [string] ? NonNullable<A[Extract<K[0], keyof A>]>
  : { readonly [I in keyof K]: NonNullable<A[Extract<K[I], keyof A>]> }
type Unindexable<A, K extends string> = K extends keyof A
  ? unknown extends A[K] ? K
  : [NonNullable<A[K]>] extends [never] ? K
  : [NonNullable<A[K]>] extends [IndexAtom] ? never : K
  : K
type IndexConstraint<A, K extends NonEmpty<string>, L> =
  [Unindexable<A, K[number]>] extends [never]
  ? [L] extends [IndexLabel<A, K>] ? unknown : never
  : never

/** Describe a key without building a physical index. */
function by<const K extends NonEmpty<string>>(...fields: K) {
  const single = fields.length === 1
  /** Select all matches for each label. A missing label fails the query. */
  function loc<const L extends ReadonlyArray<IndexLabel<Record<string, IndexAtom>, K>>>(labels: L) {
    // Keep malformed JavaScript labels intact for plan validation.
    const keys = Array.isArray(labels) ? Array.from(labels, (label: unknown) =>
      single ? [label] : Array.isArray(label) ? Array.from(label) : label) : labels
    const address: Address = { _tag: "Loc", fields, keys: keys as ReadonlyArray<ReadonlyArray<IndexAtom>> }
    return <A extends object, E, R>(input: Frame<A, E, R> & IndexConstraint<NoInfer<A>, K, L[number]>): Frame<A, E, R> =>
      applyAddress(input, address)
  }
  return { loc } as const
}

type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>
/** Schemas describe the already decoded columns required by a named operation. */
export type ColumnSchemas = Readonly<Record<string, Schema.Constraint>>
export type RequiredColumns<C extends ColumnSchemas> = { readonly [K in keyof C]: C[K]["Type"] }
type NamedFilter<A extends object> = {
  readonly [filterKey]: { readonly name: string; readonly predicate: Predicate<A> }
}

/** Name a predicate. Schemas describe required column types without decoding rows. */
export function Filter<const C extends ColumnSchemas>(name: string, options: {
  readonly requires: C
  readonly where: Predicate<RequiredColumns<C>>
}): (new () => object) & NamedFilter<RequiredColumns<C>> {
  const predicate = options.where
  return class {
    static readonly [filterKey] = { name, predicate }
  }
}

const where: {
  <A extends object>(rule: Predicate<A>): Frame.Transform<A>
  <A extends object>(rule: NamedFilter<A>): <B extends A, E, R>(self: Frame<B, E, R>) => Frame<B, E, R>
  <A extends object, E, R>(self: Frame<A, E, R>, rule: Predicate<A>): Frame<A, E, R>
  <A extends object, B extends A, E, R>(self: Frame<B, E, R>, rule: NamedFilter<A>): Frame<B, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, rule: Predicate<A> | NamedFilter<A>) => {
  const named = filterKey in rule
  const predicate = named ? rule[filterKey].predicate : rule
  const name = named ? rule[filterKey].name : undefined
  return transform(self, $ => ({ _tag: "Filter", predicate: predicate($), name }))
})

const requireValues: {
  <const K extends NonEmpty<string>>(...fields: K): <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) =>
    Frame<Present<A, Extract<K[number], keyof A>>, E, R>
  <A extends object, E, R, const K extends NonEmpty<Extract<keyof A, string>>>(
    self: Frame<A, E, R>, ...fields: K
  ): Frame<Present<A, K[number]>, E, R>
} = dual(args => args[0] instanceof Query, (self: AnyFrame, ...fields: string[]) =>
  append(self[planKey], { _tag: "RequireValues", fields }))

type Build<A extends object, P> = (fields: Fields<A>) => P

const select: {
  <A extends object, const P extends Projection>(build: Build<A, P>): Frame.Transform<A, Values<P>>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Frame<Values<P>, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, Projection>) =>
  transform(self, $ => ({ _tag: "Select", columns: Object.entries(build($)) })))

type Derived<A, P> = Omit<A, keyof P> & Values<P>

const derive: {
  <A extends object, const P extends Projection>(build: Build<A, P>): Frame.Transform<A, Derived<A, P>>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Frame<Derived<A, P>, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, Projection>) =>
  transform(self, $ => ({ _tag: "Derive", columns: Object.entries(build($)) })))

const groupBy: {
  <A extends object, const P extends Projection>(build: Build<A, P>): <E, R>(self: Frame<A, E, R>) => Grouped<A, Values<P>, E, R>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Grouped<A, Values<P>, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, Projection>) => {
  const input = self[planKey]
  const keys = Object.entries(build(makeFields<A>(input.scope)))
  return new Query({ _tag: "GroupBy", scope: input.scope, exact: input.exact, input, keys })
})

type Summary<K, P> = K extends object ? Omit<K, keyof P> & Values<P> : Values<P>

const summarize: {
  <A extends object, const P extends Projection<"group">>(build: Build<A, P>):
    <K extends object | null, E, R>(self: Query<A, K, E, R>) => Frame<Summary<K, P>, E, R>
  <A extends object, K extends object | null, E, R, const P extends Projection<"group">>(
    self: Query<A, K, E, R>, build: Build<A, P>,
  ): Frame<Summary<K, P>, E, R>
} = dual(2, <A extends object, E, R>(self: Query<A, object | null, E, R>, build: Build<A, Projection<"group">>) => {
  const plan = self[planKey]
  const keys = plan._tag === "GroupBy" ? plan.keys : null
  const columns = Object.entries(build(makeFields<A>(plan.scope)))
  return append(plan, { _tag: "Summarize", keys, columns })
})

function snapshotSortKeys(keys: ReadonlyArray<SortKey>): ReadonlyArray<SortKey> {
  return keys.map(({ expression, direction }) => ({ expression, direction }))
}

const orderBy: {
  <A extends object>(build: Build<A, NonEmpty<SortKey>>): Frame.Transform<A>
  <A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, NonEmpty<SortKey>>): Frame<A, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, NonEmpty<SortKey>>) =>
  transform(self, $ => ({
    _tag: "OrderBy",
    keys: snapshotSortKeys(build($)),
  })))

interface LagWindow {
  lag<A>(value: Expr<A>): Expr<A | null>
}

interface WholePartitionWindow {
  max<A extends Ordered | null>(value: Expr<A>): Expr<A | null>
}

type Partition<A extends object> = {
  readonly partitionBy: (fields: Fields<A>) => ReadonlyArray<Expr<Literal>>
}

type WholePartition<A extends object, P> = Partition<A> & {
  readonly frame: "whole-partition"
  readonly orderBy?: never
  readonly derive: (fields: Fields<A>, window: WholePartitionWindow) => P
}

type OrderedLag<A extends object, P> = Partition<A> & {
  readonly frame?: never
  readonly orderBy: (fields: Fields<A>) => NonEmpty<SortKey>
  readonly derive: (fields: Fields<A>, window: LagWindow) => P
}

const window: {
  /** Read a value from the preceding row in the same ordered partition. */
  <A extends object, const P extends Projection>(options: OrderedLag<A, P>): Frame.Transform<A, Merge<A, Values<P>>>
  /** Add a partition-wide value to each of its rows. */
  <A extends object, const P extends Projection>(options: WholePartition<A, P>): Frame.Transform<A, Merge<A, Values<P>>>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: OrderedLag<A, P>): Frame<Merge<A, Values<P>>, E, R>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: WholePartition<A, P>): Frame<Merge<A, Values<P>>, E, R>
} = dual(2, <A extends object, E, R>(
  self: Frame<A, E, R>, options: WholePartition<A, Projection> | OrderedLag<A, Projection>,
) => transform(self, $ => {
  const owner = Symbol()
  const partitionBy = [...options.partitionBy($)]
  const ordered = options.frame !== "whole-partition"
  const orderBy = ordered ? snapshotSortKeys(options.orderBy($)) : null
  const compute = <V>(operator: WindowNode["operator"], value: Expr<V>): Expr<V | null> =>
    makeExpr({ _tag: "Window", owner, operator, value: value[expressionNode] })
  const columns = Object.entries(ordered
    ? options.derive($, { lag: value => compute("lag", value) })
    : options.derive($, { max: value => compute("max", value) }))
  return { _tag: "Window", owner, partitionBy, orderBy, columns }
}))

type DistinctRow<A, K extends ReadonlyArray<string>> = K extends readonly [] ? A : Pick<A, Extract<K[number], keyof A>>

const distinct: {
  <const K extends readonly [] | NonEmpty<string>>(...fields: K):
    <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<DistinctRow<A, K>, E, R>
  <A extends object, E, R, const K extends readonly [] | NonEmpty<Extract<keyof A, string>>>(
    self: Frame<A, E, R>, ...fields: K
  ): Frame<DistinctRow<A, K>, E, R>
} = dual(args => args[0] instanceof Query, (self: AnyFrame, ...fields: string[]) =>
  new Query({ _tag: "Distinct", scope: Symbol(), exact: self[planKey].exact, input: self[planKey], fields }))

type DropBy<K> = { readonly by: K; readonly keep?: DropDuplicatesOptions["keep"] }

/** Keep whole rows by key in the current order. Defaults to the first row for each key. */
function dropDuplicates<const K extends NonEmpty<string>>(options: DropBy<K>):
  <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<A, E, R>
function dropDuplicates<A extends object, E, R>(
  self: Frame<A, E, R>, options: DropBy<NonEmpty<Extract<keyof A, string>>>,
): Frame<A, E, R>
function dropDuplicates(...args: [DropBy<readonly string[]>] | [AnyFrame, DropBy<readonly string[]>]): PlanOrTransform {
  const options = args.length === 1 ? args[0] : args[1]
  const keep = options?.keep
  const snapshot: DropDuplicatesOptions = { by: snapshotNames(options?.by), keep: keep === undefined ? "first" : keep }
  const apply: SameRows = input =>
    new Query({ _tag: "DropDuplicates", scope: Symbol(), exact: input[planKey].exact, input: input[planKey], options: snapshot })
  return args.length === 1 ? apply : apply(args[0])
}

const series: {
  <A extends object, B>(column: (fields: Fields<A>) => Expr<B>): <E, R>(self: Frame<A, E, R>) => Series<B, E, R>
  <A extends object, E, R, B>(self: Frame<A, E, R>, column: (fields: Fields<A>) => Expr<B>): Series<B, E, R>
} = dual(2, <A extends object, E, R, B>(input: Frame<A, E, R>, column: (fields: Fields<A>) => Expr<B>) => {
  const plan = input[planKey]
  return columnSeries(plan, column(makeFields<A>(plan.scope)))
})

const limit: {
  (rows: number): SameRows
  <A extends object, E, R>(self: Frame<A, E, R>, rows: number): Frame<A, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, rows: number) => append(self[planKey], { _tag: "Limit", rows }))

function withArithmetic(options: ArithmeticOptions): SameRows
function withArithmetic<A extends object, E, R>(self: Frame<A, E, R>, options: ArithmeticOptions): Frame<A, E, R>
function withArithmetic(...args: [ArithmeticOptions] | [AnyFrame, ArithmeticOptions]): PlanOrTransform {
  const options = args.length === 1 ? args[0] : args[1]
  const snapshot = { mode: options.mode, inputs: options.inputs }
  const apply: SameRows = source =>
    new Query({ _tag: "Arithmetic", scope: Symbol(), exact: true, input: source[planKey], options: snapshot })
  return args.length === 1 ? apply : apply(args[0])
}

function explain(input: Frame<object, unknown, unknown>) {
  return explainPlan(input[planKey])
}

/** Filter, reorder or address whole rows without changing the columns. */
export const Rows = {
  /**
   * Keep rows for which the expression is true. Both false and null drop a row.
   * @example `shelf.pipe(Rows.where($ => $.copies.lt(3)))`
   */
  where,
  /** Sort by the given expressions in priority order. Include a unique tie-breaker for positional access. */
  orderBy,
  /** Take positions from start (inclusive) to end (exclusive). Negative bounds count from the end. */
  slice,
  /** Select zero-based positions in request order. Repeats are preserved and missing positions fail. */
  takeAt,
  /** Keep the first, last or no row for repeated keys. Defaults to the first in the current order. */
  dropDuplicates,
} as const

/** Project or compute fields. Every expression in one step sees the same input row. */
export const Columns = {
  /** Keep exactly the named expressions. Rename a field with `Columns.select($ => ({ album: $.title }))`. */
  select,
  /** Add or replace fields. All expressions see the same input. Use another step to reference a new field. */
  derive,
} as const

export const Index = {
  /** Describe lookup keys. Call `.loc(labels)` to request all matches in label order. Missing labels fail. */
  by,
} as const

/** Build a lazy plan, then pass an execution layer to the Effect or Stream that reads it. */
export const Frame = {
  /** Use an array of typed rows. An optional row schema decodes the whole array at execution. */
  fromRows,
  /** Repeat the read on each run. Supply a row schema to decode an unknown array. */
  fromEffect,
  /** Subscribe on each run. A supplied schema decodes each requested record individually. */
  fromStream,
  /** Drop rows with missing, null or undefined fields among the names given. Narrow the retained fields. */
  requireValues,
  /** Choose group keys. Follow with `Frame.summarize` to produce rows. */
  groupBy,
  /** Compute aggregate expressions per group or once for the whole input, even on empty input. */
  summarize,
  /** Add columns from ordered `lag` or whole-partition `max` without collapsing the rows. */
  window,
  /** Match shared keys and check cardinality. A left join makes unmatched right-hand fields null. */
  join,
  /** Append compatible frames in argument order, preserving repeated rows. Call `Frame.concat(a, b)` directly. */
  concat,
  /** Project unique combinations of the named fields, or unique whole rows with no arguments. */
  distinct,
  /** Turn the declared levels into columns. Only absent cells get the fill value. Duplicate cells fail. */
  pivot,
  /** Emit one row for each selected column, preserving column order and remaining fields. */
  unpivot,
  /** Compare unique keys and selected fields. Emit added, removed and changed rows. */
  diff,
  /** Select one expression as a lazy series for `Series.quantile`. */
  series,
  /** Use exact fractions of the original binary64 values throughout the local plan. */
  withArithmetic,
  /** Restrict the input to subsequent steps to at most this many rows. This changes the plan. */
  limit,
  /** Inspect a plan synchronously without reading data or building any layers. */
  explain,
  /** Validate capabilities and declared columns. Requires only Executor, leaving the source unopened. */
  check,
  /**
   * Collect the entire result as an Effect. Exceeding `maxRows` fails with OutputLimitExceeded.
   * @example `Frame.collect(plan, { maxRows: 100 }).pipe(Effect.provide(Frame.local))`
   */
  collect,
  /** Return up to `rows` results. The source may stop before a later error is encountered. */
  preview,
  /** Open a Stream on subscription. Earlier rows can reach the consumer before a failure. */
  stream,
  /** Run an Effect sink on the rows, preserving the sink's output, errors and service requirements. */
  run,
  /** Ask the executor to write to a native target such as `Polars.sinkParquet(path)`. */
  write,
  /** Read once and retain the result for the lifetime of the caller's Scope. */
  materialize,
  /** Share one read inside the callback. Return the finished results before the snapshot expires. */
  withMaterialized,
  /** Layer providing an Executor for arrays, effects and streams. Supply source services separately. */
  local,
} as const
