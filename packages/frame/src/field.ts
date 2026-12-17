import { type Optic, Schema, type Types } from "effect"
import { type Expr, ifElse } from "./expr.ts"
import type { Literal } from "./internal/expression.ts"
import type { NonEmpty } from "./internal/options.ts"

type ScalarKey<S> = {
  [K in keyof S]-?: {} extends Pick<S, K> ? never : S[K] extends Literal ? K : never
}[keyof S] & string
// Infer K from the argument, then require one of the individual keys.
// A union would make a single update claim to replace multiple columns.
type SingleKey<K> = [name: K] & (K extends unknown ? [name: K] : never)
type Column<K extends string, V> = Readonly<Record<K, Expr<V>>>
// A nested expression inherits null or undefined from its parents, even for a required leaf.
type ReadSource<K extends string, V> = Readonly<Record<K, V | Expr<V>>>
  | (Expr<Readonly<Record<K, V>> | null | undefined> & Column<K, V | null | undefined>)
type Change<V, Out extends V = V> = (value: Expr<V>) => Expr<Out>
type Test<V> = (value: Expr<V>) => Expr<boolean | null>

/** A projection for Frame.derive. Only the focused column is required. */
export interface FieldUpdate<K extends string, V, Out extends V = V> {
  (fields: Column<K, V>): Column<K, Out>
  readonly field: K
}

/** A predicate for Frame.where that can also update just the matching cells. */
export interface FieldSelection<K extends string, V> {
  (fields: Column<K, V>): Expr<boolean | null>
  readonly over: (change: Change<V>) => FieldUpdate<K, V>
}

/** A reusable field of a decoded record. Reads and query steps require only that field. */
export interface Field<S extends object, K extends keyof S & string> {
  readonly name: K
  /** A total Effect lens for plain records in memory. */
  readonly lens: Optic.Lens<S, S[K]>
  /** Read the value on a record or build a fresh expression in the caller's scope. */
  readonly read: <T extends ReadSource<K, S[K]>>(source: T) => T[K]
  /** Build a projection replacing the field on every row. */
  readonly over: <Out extends S[K]>(change: Change<S[K], Out>) => FieldUpdate<K, S[K], Out>
  /** Select the values for which the expression is true. False and null leave the cell untouched. */
  readonly when: (test: Test<S[K]>) => FieldSelection<K, S[K]>
}

export type FieldRef = { readonly name: string }
export type FieldList = NonEmpty<FieldRef>
export type FieldInput<F> = F extends Field<infer S, infer K> ? Pick<S, K> : never
// A dynamic list or a union of names would promise columns that might not be selected.
export type FixedFields<F extends FieldList> = number extends F["length"] ? never : true extends Types.IsUnion<F> ? never : {
  [I in keyof F]: [FieldInput<F[I]>] extends [never] ? never : true extends Types.IsUnion<F[I]["name"]> ? never : F[I]
}

/** Focus on one required scalar field of a struct. The schema describes decoded types, without validating replacements. */
export const field: <C extends Schema.Struct.Fields, const K extends ScalarKey<Schema.Struct.Type<C>>>(
  schema: Schema.Struct<C>, ...key: SingleKey<K>
) => Field<Schema.Struct.Type<C>, K> = makeField

function makeField<C extends Schema.Struct.Fields, K extends ScalarKey<Schema.Struct.Type<C>>>(
  schema: Schema.Struct<C>, name: K
): Field<Schema.Struct.Type<C>, K>
function makeField<S extends Record<K, Literal>, K extends string>(schema: Schema.Schema<S>, name: K): Field<S, K> {
  type V = S[K]
  const lens = Schema.toIsoSource(schema).key(name)
  const read = <T extends ReadSource<K, V>>(source: T): T[K] => source[name]
  // Fields proxies synthesize columns on demand. Only project the new value and let derive keep the rest.
  const over = <Out extends V>(change: Change<V, Out>): FieldUpdate<K, V, Out> => Object.assign(
    (fields: Column<K, V>) => ({ [name]: change(read(fields)) }) as Column<K, Out>,
    { field: name },
  )
  const when = (test: Test<V>): FieldSelection<K, V> => Object.assign(
    (fields: Column<K, V>) => test(read(fields)),
    { over: (change: Change<V>) => over(value => ifElse(test(value), change(value), value)) },
  )
  return Object.freeze({ name, lens, read, over, when })
}

type Keys<S> = { readonly [K in ScalarKey<S>]: K }
type Lookup<S extends object> = {
  <const K extends ScalarKey<S>>(...key: SingleKey<K>): Field<S, K>
  <const K extends ScalarKey<S>>(pick: (keys: Keys<S>) => K & (true extends Types.IsUnion<K> ? never : unknown)): Field<S, K>
}

/** A regular Effect struct with a typed lookup for its scalar fields. */
export interface WithOptics<C extends Schema.Struct.Fields> extends Schema.Struct<C> {
  readonly Rebuild: WithOptics<C>
  readonly optic: Lookup<Schema.Struct.Type<C>>
}

/** Opt in on a new struct without modifying the input schema or Effect's prototypes. */
export function withOptics<C extends Schema.Struct.Fields>(schema: Schema.Struct<C>): WithOptics<C> {
  type S = Schema.Struct.Type<C>
  // The selector receives literal keys. It neither runs on records nor captures query expressions.
  const keys = Object.freeze(Object.fromEntries(Object.keys(schema.fields).map(name => [name, name]))) as Keys<S>
  function optic<K extends ScalarKey<S>>(pick: K | ((keys: Keys<S>) => K)): Field<S, K> {
    const name = typeof pick === "function" ? pick(keys) : pick
    if (typeof name !== "string" || !Object.hasOwn(keys, name)) throw new TypeError("Pick one field of this struct")
    return makeField(schema, name)
  }
  return Schema.make<WithOptics<C>>(schema.ast, { fields: schema.fields, mapFields: schema.mapFields, optic })
}
