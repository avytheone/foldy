import type { Frame } from "@foldy/frame"
import { expressionNode } from "@foldy/frame/adapter"
import type { Types } from "effect"
import { fail, StatsError } from "../error.ts"

/** Callbacks remain callable, including in packages built on the stats adapter. */
export type Selector<A extends object, V> = (fields: Frame.Fields<A>) => Frame.Expr<V | null | undefined>
export type NumericColumns<A extends object, K extends string> =
  (fields: Frame.Fields<A>) => Readonly<Record<K, Frame.Expr<number | null | undefined>>>

/** A field can be used wherever its read function fits the current row. */
export interface FieldReader<F> {
  readonly name: string
  readonly lens: { readonly get: (row: never) => unknown }
  readonly read: F
}
export type Reader<F> = F | FieldReader<F>
export type Column<A extends object, V> = Reader<Selector<A, V>>
type Named<F> = F extends (fields: infer A) => infer R
  ? { readonly [K in keyof R]: Reader<(fields: A) => R[K]> }
  : never
type Input<F> = F | (F extends (source: never) => unknown ? FieldReader<F> : never)
type Order<Keys, O> = O extends { readonly columns: (fields: infer A) => unknown }
  ? { [K in keyof Keys]: Keys[K] | (FieldReader<(fields: A) => Frame.Expr<unknown>> & { readonly name: Keys[K] }) }
  : Keys

/** Widen the method input without changing the callable members of existing options types. */
export type WithFields<O> = {
  [K in keyof O]: K extends "columns" | "predictors" ? O[K] | Named<O[K]>
    : K extends "rowOrder" ? Order<O[K], O>
    : K extends "time" | "value" | "clusterBy" | "response" | "exposure" | "key" ? Input<O[K]>
    : O[K]
}
export type Columns<A extends object, K extends string, V = number | null | undefined> =
  | ((fields: Frame.Fields<A>) => Readonly<Record<K, Frame.Expr<V>>>)
  | Readonly<Record<K, Reader<(fields: Frame.Fields<A>) => Frame.Expr<V>>>>

// Without a surrounding frame, infer the minimum row from the fields themselves.
// The lens supplies the decoded value type, but is never used to build a query.
export interface Focus<V> extends FieldReader<(source: never) => unknown> {
  readonly lens: { readonly get: (row: never) => V }
}
export type Measures = Readonly<Record<string, Focus<number | null>>>
export type FieldRow<F> = Types.Simplify<Types.UnionToIntersection<
  F extends Focus<infer V> ? Readonly<Record<F["name"], V>> : never
>> extends infer Row extends object ? Row : never

export function isField(input: unknown): input is FieldReader<(source: never) => unknown> {
  return typeof input === "object" && input !== null &&
    "name" in input && typeof input.name === "string" && "read" in input && typeof input.read === "function" &&
    "lens" in input && typeof input.lens === "object" && input.lens !== null &&
    "get" in input.lens && typeof input.lens.get === "function"
}

export function reader<F extends (source: never) => unknown>(input: Reader<F>, name: string): F {
  if (typeof input === "function") return input
  if (isField(input)) return input.read
  return fail("InvalidArgument", `${name} requires a selector or field`)
}

export function selecting<B>(name: string, run: () => B): B {
  try {
    return run()
  } catch (cause) {
    if (cause instanceof StatsError) throw cause
    throw new StatsError({ reason: "SelectorFailed", message: `${name} selector failed`, cause })
  }
}

function checked<V>(expression: Frame.Expr<V>, name: string) {
  if (!expression?.[expressionNode]) fail("InvalidArgument", `${name} must return a row expression`)
  return expression
}

export function column<A extends object, V>(
  input: Reader<(fields: Frame.Fields<A>) => Frame.Expr<V>>, fields: Frame.Fields<A>, name: string,
) {
  return selecting(name, () => checked(reader(input, name)(fields), name))
}

/** Bind each named input once in the same scope as a projection callback. */
export function columns<A extends object, K extends string, V>(
  input: Columns<A, K, V>, fields: Frame.Fields<A>, name: string,
): Array<[K, Frame.Expr<V>]> {
  function bind<T>(values: Readonly<Record<K, T>>, read: (value: T, key: K) => Frame.Expr<V>): Array<[K, Frame.Expr<V>]> {
    if (!values || typeof values !== "object" || Array.isArray(values)) fail("InvalidArgument", "Expected named columns")
    const keys = Object.keys(values) as K[]
    if (keys.length === 0 || keys.some(k => k.length === 0)) fail("InvalidArgument", "Expected at least one nonempty column name")
    return keys.map(key => [key, checked(read(values[key], key), key)])
  }
  return selecting(name, () => typeof input === "function"
    ? bind(input(fields), expr => expr)
    : bind(input, (item, key) => reader(item, key)(fields)))
}
