import type { Schema, Types } from "effect"
import { dual } from "effect/Function"
import { type Expr, type ExprPhase, type ExprValue, type Fields, ifElse, makeExpr, makeFields, type SortKey } from "./expr.ts"
import type { Field, FieldInput, FieldList, FieldRef, FieldSelection, FieldUpdate, FixedFields } from "./field.ts"
import type { Frame } from "./index.ts"
import { explainPlan } from "./internal/explain.ts"
import { expressionNode, type Literal, type Ordered } from "./internal/expression.ts"
import { type Merge, type NonEmpty, snapshotNames } from "./internal/options.ts"
import type { Address, ArithmeticOptions, DropDuplicatesOptions, Float64Extension, Float64Projection, IndexAtom, Operation, Plan, ScopedColumns } from "./internal/plan.ts"
import { type AnyFrame, type PlanOrTransform, planKey, Query, type Snapshot } from "./internal/query.ts"
import type { Condition, Matching, Selection } from "./selection.ts"
import { columnSeries, type Series } from "./series.ts"

const filterKey = Symbol("Frame.Filter")

/** A snapshot whose rows remain available within the scope that created it. */
export type Materialized<A extends object> = Snapshot<A>
/** Result row of a lazy query. */
export type Row<T> = T extends Frame<infer A, unknown, unknown> ? A : never
/** Source errors. Execution can also fail with Frame.Failure. */
export type Error<T> = T extends Frame<object, infer E, unknown> ? E : never
/** Source services required in addition to Frame.Executor. */
export type Services<T> = T extends Frame<object, unknown, infer R> ? R : never
/** Transform a query while preserving its source errors and services. */
export type Transform<A extends object, B extends object = A> = <E, R>(input: Frame<A, E, R>) => Frame<B, E, R>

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
export const slice: {
  (start: number, end?: number): SameRows
  <A extends object, E, R>(self: Frame<A, E, R>, start: number, end?: number): Frame<A, E, R>
} = dual(args => args[0] instanceof Query, <A extends object, E, R>(self: Frame<A, E, R>, start: number, end?: number) =>
  applyAddress(self, { _tag: "Slice", start, end }))

/** Select zero-based positions in request order, preserving repeats. Negative positions count from the end. */
export function takeAt(positions: ReadonlyArray<number>): SameRows
export function takeAt<A extends object, E, R>(self: Frame<A, E, R>, positions: ReadonlyArray<number>): Frame<A, E, R>
export function takeAt(...args: [ReadonlyArray<number>] | [AnyFrame, ReadonlyArray<number>]): PlanOrTransform {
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

/** Describe lookup keys. Call `.loc(labels)` for all matches in label order. Missing labels fail. */
export function indexBy<const K extends NonEmpty<string>>(...fields: K) {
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
export interface NamedFilter<A extends object> {
  new(): object
  readonly [filterKey]: { readonly name: string; readonly predicate: Predicate<A> }
}

/** Name a predicate. Schemas describe required column types without decoding rows. */
export function Filter<const C extends ColumnSchemas>(name: string, options: {
  readonly requires: C
  readonly where: Predicate<RequiredColumns<C>>
}): NamedFilter<RequiredColumns<C>> {
  const predicate = options.where
  return class {
    static readonly [filterKey] = { name, predicate }
  }
}

/**
 * Keep rows for which the expression is true. Both false and null drop a row.
 * @example `shelf.pipe(Frame.where($ => $.copies.lt(3)))`
 */
export const where: {
  <K extends string, V>(rule: FieldSelection<K, V>): <A extends Record<K, V>, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>
  <A extends object>(rule: Condition<A>): <B extends A, E, R>(self: Frame<B, E, R>) => Frame<B, E, R>
  <A extends object>(rule: Predicate<A>): Transform<A>
  <A extends object>(rule: NamedFilter<A>): <B extends A, E, R>(self: Frame<B, E, R>) => Frame<B, E, R>
  <A extends object, E, R>(self: Frame<A, E, R>, rule: Predicate<A>): Frame<A, E, R>
  <A extends object, B extends A, E, R>(self: Frame<B, E, R>, rule: NamedFilter<A>): Frame<B, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, rule: Predicate<A> | NamedFilter<A>) => {
  const named = filterKey in rule
  const predicate = named ? rule[filterKey].predicate : rule
  const name = named ? rule[filterKey].name : undefined
  return transform(self, $ => ({ _tag: "Filter", predicate: predicate($), name }))
})

/** Drop rows with missing, null or undefined fields among the names given. Narrow the retained fields. */
export const requireValues: {
  <const K extends NonEmpty<string>>(...fields: K): <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) =>
    Frame<Present<A, Extract<K[number], keyof A>>, E, R>
  <A extends object, E, R, const K extends NonEmpty<Extract<keyof A, string>>>(
    self: Frame<A, E, R>, ...fields: K
  ): Frame<Present<A, K[number]>, E, R>
} = dual(args => args[0] instanceof Query, (self: AnyFrame, ...fields: string[]) =>
  append(self[planKey], { _tag: "RequireValues", fields }))

type Build<A extends object, P> = (fields: Fields<A>) => P

type RequiredFields<F extends FieldList> = Types.UnionToIntersection<FieldInput<F[number]>> & object
type Selected<A, F extends FieldList> = Readonly<Pick<A, Extract<F[number]["name"], keyof A>>>

/** Project fields, apply a reusable selection, or build named expressions. */
export const select: {
  <A extends object, const P extends Projection>(build: Build<A, P>): Transform<A, Values<P>>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Frame<Values<P>, E, R>
  <B extends object, F extends FieldList>(selection: Selection<B, F>):
    <A extends B & RequiredFields<F>, E, R>(self: Frame<A, E, R>) => Frame<Selected<A, F>, E, R>
  <B extends object, F extends FieldList, A extends B & RequiredFields<F>, E, R>(
    self: Frame<A, E, R>, selection: Selection<B, F>
  ): Frame<Selected<A, F>, E, R>
  <const F extends FieldList>(...fields: F & FixedFields<F>):
    <A extends RequiredFields<F>, E, R>(self: Frame<A, E, R>) => Frame<Selected<A, F>, E, R>
  <const F extends FieldList, A extends RequiredFields<F>, E, R>(
    self: Frame<A, E, R>, ...fields: F & FixedFields<F>
  ): Frame<Selected<A, F>, E, R>
} = dual(args => args[0] instanceof Query, <A extends object, E, R>(
  self: Frame<A, E, R>, first: Build<A, Projection> | Selection<A, FieldList> | FieldRef, ...rest: FieldRef[]
) => {
  if (typeof first === "function") return transform(self, $ => ({ _tag: "Select", columns: Object.entries(first($)) }))
  let input = self
  let fields: FieldList
  if ("_tag" in first) {
    const { rows } = first
    input = typeof rows === "function" ? where(self, rows) : applyAddress(self, rows)
    fields = first.fields
  } else {
    fields = [first, ...rest]
  }
  const keys = new Set(fields.map(field => field.name))
  return transform(input, $ => ({ _tag: "Select", columns: Array.from(keys, key => [key, $[key as keyof Fields<A>]]) }))
})

type Derived<A, P> = Omit<A, keyof P> & Values<P>

/** Add or replace fields. All expressions see the same input. Use another step to reference a new field. */
export const derive: {
  <K extends string, V, Out extends V>(build: FieldUpdate<K, V, Out>): <A extends Record<K, V>, E, R>(self: Frame<A, E, R>) =>
    Frame<Derived<A, Readonly<Record<K, Expr<Out>>>>, E, R>
  <A extends object, const P extends Projection>(build: Build<A, P>): Transform<A, Derived<A, P>>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Frame<Derived<A, P>, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, Projection>) =>
  transform(self, $ => ({ _tag: "Derive", columns: Object.entries(build($)) })))

type Focus<K extends string, V> = { readonly name: K; readonly over: FieldSelection<K, V>["over"] }
type UpdateTarget<B extends object, K extends string, V> = FieldSelection<K, V> | Matching<B, readonly [Focus<K, V>]>
type Change<V> = Parameters<FieldSelection<string, V>["over"]>[0]
type Updated<A, K extends string, V> = Derived<A, Readonly<Record<K, Expr<V>>>>

/** Change one selected column only where a predicate holds, retaining the entire input row. */
export const update: {
  <B extends object, K extends string, V>(target: UpdateTarget<B, K, V>, change: Change<NoInfer<V>>):
    <A extends B & Record<K, V>, E, R>(self: Frame<A, E, R>) => Frame<Updated<A, K, V>, E, R>
  <B extends object, K extends string, V, A extends B & Record<K, V>, E, R>(
    self: Frame<A, E, R>, target: UpdateTarget<B, K, V>, change: Change<NoInfer<V>>
  ): Frame<Updated<A, K, V>, E, R>
} = dual(3, <E, R, V extends Literal>(
  self: Frame<Record<string, V>, E, R>, target: UpdateTarget<Record<string, V>, string, V>, change: Change<V>
) => {
  if (typeof target === "function") return derive(self, target.over(change))
  if (typeof target.rows !== "function" || target.fields.length !== 1) {
    throw new TypeError("Frame.update requires a predicate and exactly one field")
  }
  const key = target.fields[0].name
  return derive(self, $ => {
    const value = $[key]!
    return { [key]: ifElse(target.rows($), change(value), value) }
  })
})

/** Choose group keys. Follow with `Frame.summarize` to produce rows. */
export const groupBy: {
  <A extends object, const P extends Projection>(build: Build<A, P>): <E, R>(self: Frame<A, E, R>) => Grouped<A, Values<P>, E, R>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Grouped<A, Values<P>, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, Projection>) => {
  const input = self[planKey]
  const keys = Object.entries(build(makeFields<A>(input.scope)))
  return new Query({ _tag: "GroupBy", scope: input.scope, exact: input.exact, input, keys })
})

type Summary<K, P> = K extends object ? Omit<K, keyof P> & Values<P> : Values<P>

/** Compute aggregate expressions per group or once for the whole input, even on empty input. */
export const summarize: {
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

/** Sort by the given expressions in priority order. Include a unique tie-breaker for positional access. */
export const orderBy: {
  <A extends object>(build: Build<A, NonEmpty<SortKey>>): Transform<A>
  <A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, NonEmpty<SortKey>>): Frame<A, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, build: Build<A, NonEmpty<SortKey>>) =>
  transform(self, $ => ({
    _tag: "OrderBy",
    keys: snapshotSortKeys(build($)),
  })))

type Filled<A> = A extends null | undefined ? null : A

/** Operations available in the ordered branch of Frame.window. */
export interface LagWindow {
  /** Read an earlier row. The offset defaults to one and counts missing cells. */
  lag<A>(value: Expr<A>, offset?: number): Expr<A | null>
  /** Read a later row. The offset defaults to one and counts missing cells. */
  lead<A>(value: Expr<A>, offset?: number): Expr<A | null>
  /** Keep known cells and use the nearest earlier known value for missing ones. */
  forwardFill<A>(value: Expr<A>): Expr<Filled<A>>
  /** Keep known cells and use the nearest later known value for missing ones. */
  backwardFill<A>(value: Expr<A>): Expr<Filled<A>>
  /** One-based position in this partition, including rows with missing values. */
  rowNumber(): Expr<number>
}

export interface WholePartitionWindow {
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

type OrderedWindow<A extends object, P> = Partition<A> & {
  readonly frame?: never
  readonly orderBy: (fields: Fields<A>) => NonEmpty<SortKey>
  readonly derive: (fields: Fields<A>, window: LagWindow) => P
}

/** Use ordered neighbors, fill missing values, number rows or repeat a partition maximum in the original row order. */
export const window: {
  /** Work within each ordered partition. Equal sort keys retain input order. */
  <A extends object, const P extends Projection>(options: OrderedWindow<A, P>): Transform<A, Merge<A, Values<P>>>
  /** Add a partition-wide value to each of its rows. */
  <A extends object, const P extends Projection>(options: WholePartition<A, P>): Transform<A, Merge<A, Values<P>>>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: OrderedWindow<A, P>): Frame<Merge<A, Values<P>>, E, R>
  <A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: WholePartition<A, P>): Frame<Merge<A, Values<P>>, E, R>
} = dual(2, <A extends object, E, R>(
  self: Frame<A, E, R>, options: WholePartition<A, Projection> | OrderedWindow<A, Projection>,
) => transform(self, $ => {
  const owner = Symbol()
  const partitionBy = [...options.partitionBy($)]
  const ordered = options.frame !== "whole-partition"
  const orderBy = ordered ? snapshotSortKeys(options.orderBy($)) : null
  const columns = Object.entries(ordered
    ? options.derive($, {
        lag: (value, offset = 1) => makeExpr({ _tag: "Window", owner, operator: "lag", value: value[expressionNode], offset }),
        lead: (value, offset = 1) => makeExpr({ _tag: "Window", owner, operator: "lead", value: value[expressionNode], offset }),
        forwardFill: value => makeExpr({ _tag: "Window", owner, operator: "forwardFill", value: value[expressionNode] }),
        backwardFill: value => makeExpr({ _tag: "Window", owner, operator: "backwardFill", value: value[expressionNode] }),
        rowNumber: () => makeExpr({ _tag: "Window", owner, operator: "rowNumber" }),
      })
    : options.derive($, {
        max: value => makeExpr({ _tag: "Window", owner, operator: "max", value: value[expressionNode] }),
      }))
  return { _tag: "Window", owner, partitionBy, orderBy, columns }
}))

type DistinctRow<A, K extends ReadonlyArray<string>> = K extends readonly [] ? A : Pick<A, Extract<K[number], keyof A>>

/** Project unique combinations of the named fields, or unique whole rows with no arguments. */
export const distinct: {
  <const K extends readonly [] | NonEmpty<string>>(...fields: K):
    <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<DistinctRow<A, K>, E, R>
  <A extends object, E, R, const K extends readonly [] | NonEmpty<Extract<keyof A, string>>>(
    self: Frame<A, E, R>, ...fields: K
  ): Frame<DistinctRow<A, K>, E, R>
} = dual(args => args[0] instanceof Query, (self: AnyFrame, ...fields: string[]) =>
  new Query({ _tag: "Distinct", scope: Symbol(), exact: self[planKey].exact, input: self[planKey], fields }))

type DropBy<K> = { readonly by: K; readonly keep?: DropDuplicatesOptions["keep"] }

/** Keep whole rows by key in the current order. Defaults to the first row for each key. */
export function dropDuplicates<const K extends NonEmpty<string>>(options: DropBy<K>):
  <A extends object, E, R>(self: WithFields<A, E, R, K[number]>) => Frame<A, E, R>
export function dropDuplicates<A extends object, E, R>(
  self: Frame<A, E, R>, options: DropBy<NonEmpty<Extract<keyof A, string>>>,
): Frame<A, E, R>
export function dropDuplicates(...args: [DropBy<readonly string[]>] | [AnyFrame, DropBy<readonly string[]>]): PlanOrTransform {
  const options = args.length === 1 ? args[0] : args[1]
  const keep = options?.keep
  const snapshot: DropDuplicatesOptions = { by: snapshotNames(options?.by), keep: keep === undefined ? "first" : keep }
  const apply: SameRows = input =>
    new Query({ _tag: "DropDuplicates", scope: Symbol(), exact: input[planKey].exact, input: input[planKey], options: snapshot })
  return args.length === 1 ? apply : apply(args[0])
}

/** Select one field or expression as a lazy series for `Frame.quantile`. */
export const series: {
  <A extends object, B>(column: (fields: Fields<A>) => Expr<B>): <E, R>(self: Frame<A, E, R>) => Series<B, E, R>
  <A extends object, E, R, B>(self: Frame<A, E, R>, column: (fields: Fields<A>) => Expr<B>): Series<B, E, R>
  <S extends object, K extends keyof S & string>(field: Field<S, K>):
    <A extends Pick<S, K>, E, R>(self: Frame<A, E, R>) => Series<A[K], E, R>
  <S extends object, K extends keyof S & string, A extends Pick<S, K>, E, R>(
    self: Frame<A, E, R>, field: Field<S, K>
  ): Series<A[K], E, R>
} = dual(2, <A extends object, E, R, B>(input: Frame<A, E, R>, column: ((fields: Fields<A>) => Expr<B>) | FieldRef) => {
  const plan = input[planKey]
  const fields = makeFields<A>(plan.scope)
  return columnSeries(plan, typeof column === "function" ? column(fields) : fields[column.name as keyof Fields<A>])
})

/** Restrict the input to subsequent steps to at most this many rows. This changes the plan. */
export const limit: {
  (rows: number): SameRows
  <A extends object, E, R>(self: Frame<A, E, R>, rows: number): Frame<A, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, rows: number) => append(self[planKey], { _tag: "Limit", rows }))

/** Use exact fractions of the original binary64 values throughout the local plan. */
export function withArithmetic(options: ArithmeticOptions): SameRows
export function withArithmetic<A extends object, E, R>(self: Frame<A, E, R>, options: ArithmeticOptions): Frame<A, E, R>
export function withArithmetic(...args: [ArithmeticOptions] | [AnyFrame, ArithmeticOptions]): PlanOrTransform {
  const options = args.length === 1 ? args[0] : args[1]
  const snapshot = { mode: options.mode, inputs: options.inputs }
  const apply: SameRows = source =>
    new Query({ _tag: "Arithmetic", scope: Symbol(), exact: true, input: source[planKey], options: snapshot })
  return args.length === 1 ? apply : apply(args[0])
}

/** Inspect a plan synchronously without reading data or building any layers. */
export function explain(input: Frame<object, unknown, unknown>) {
  return explainPlan(input[planKey])
}
