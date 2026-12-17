import type { Schema } from "effect"
import type { Expr, Fields } from "./expr.ts"
import { type FieldList, type FieldSelection, type FixedFields, withOptics } from "./field.ts"
import type { Address } from "./internal/plan.ts"

// Portable .d.ts files for modules that export their rules without importing the Frame namespace.
export type { Expr, Fields } from "./expr.ts"
export type { Field, FieldSelection, FieldUpdate, WithOptics } from "./field.ts"

type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>
type Positions = Extract<Address, { _tag: "Slice" | "TakeAt" }>

/** Reusable row and column choices. No source, captured expression or executor. */
export interface Selection<A extends object, F extends FieldList> {
  readonly _tag: "Selection"
  readonly rows: Predicate<A> | Positions
  readonly fields: F
}

/** A predicate identifies each row at most once, so a single column can also be updated. */
export interface Matching<A extends object, F extends FieldList> extends Selection<A, F> {
  readonly rows: Predicate<A>
}

/** Pick a fixed set of fields after choosing a predicate or positions. */
export interface SelectFields<A extends object, Filtered extends boolean> {
  <const F extends FieldList>(...fields: F & FixedFields<F>): Filtered extends true ? Matching<A, F> : Selection<A, F>
}

export interface Condition<A extends object> {
  (fields: Fields<A>): Expr<boolean | null>
  readonly select: SelectFields<A, true>
}

export interface PositionSelection {
  readonly select: SelectFields<object, false>
}

/** Bind a condition to a decoded row contract, or reuse a field predicate. */
function where<K extends string, V>(test: FieldSelection<K, V>): Condition<Readonly<Record<K, V>>>
function where<A extends object>(schema: Schema.Schema<A>, test: Predicate<A>): Condition<A>
function where<A extends object>(first: Predicate<A> | Schema.Schema<A>, test?: Predicate<A>): Condition<A> {
  const rows = test ?? (first as Predicate<A>)
  const select = <const F extends FieldList>(...fields: F): Matching<A, F> =>
    Object.freeze({ _tag: "Selection", rows, fields: Object.freeze(fields) })
  return Object.freeze(Object.assign((fields: Fields<A>) => rows(fields), { select }))
}

function range(rows: Positions): PositionSelection {
  const select = <const F extends FieldList>(...fields: F): Selection<object, F> =>
    Object.freeze({ _tag: "Selection", rows, fields: Object.freeze(fields) })
  return Object.freeze({ select })
}

/** Describe a half-open range of rows, relative to the input at the point of use. */
function slice(start: number, end?: number): PositionSelection {
  return range(Object.freeze({ _tag: "Slice", start, end }))
}

/** Capture positions now. Negative indices, order and repeats follow Frame.takeAt. */
function takeAt(positions: ReadonlyArray<number>): PositionSelection {
  const copy = Array.isArray(positions) ? Object.freeze(Array.from(positions)) : positions
  return range(Object.freeze({ _tag: "TakeAt", positions: copy }))
}

export const Selection = { withOptics, where, slice, takeAt } as const
