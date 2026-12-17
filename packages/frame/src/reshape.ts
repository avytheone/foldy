import type { Frame } from "./index.ts"
import type { Literal } from "./internal/expression.ts"
import { type Merge, type NonEmpty, snapshotNames } from "./internal/options.ts"
import type { PivotOptions, UnpivotOptions } from "./internal/plan.ts"
import { type AnyFrame, type PlanOrTransform, planKey, Query } from "./internal/query.ts"

type Pivot<I, C, V, L, F> = {
  readonly index: I; readonly columns: C; readonly values: V; readonly levels: L; readonly fill: F
}
type PivotInput<I extends string, C extends string, V extends string> =
  Record<I | C | V, unknown> & Record<C, string | null>
type PivotRow<A, I extends keyof A, L extends string, Value> = Merge<Pick<A, I>, Readonly<Record<L, Value>>>

/** Turn the declared levels into columns. Only absent cells get the fill value. Duplicate cells fail. */
export function pivot<const I extends ReadonlyArray<string>, C extends string, V extends string,
  const L extends NonEmpty<string>, const F extends Literal>(options: Pivot<I, C, V, L, F>):
  <A extends PivotInput<I[number], C, V>, E, R>(self: Frame<A, E, R>) =>
    Frame<PivotRow<A, I[number], L[number], A[V] | F>, E, R>
export function pivot<const I extends ReadonlyArray<string>, C extends string, V extends string,
  const L extends NonEmpty<string>, const F extends Literal, A extends PivotInput<I[number], C, V>, E, R>(
  self: Frame<A, E, R>, options: Pivot<I, C, V, L, F>,
): Frame<PivotRow<A, I[number], L[number], A[V] | F>, E, R>
export function pivot(...args: [PivotOptions] | [AnyFrame, PivotOptions]): PlanOrTransform {
  const config = args.length === 1 ? args[0] : args[1]
  const options = { ...config, index: snapshotNames(config.index), levels: snapshotNames(config.levels) }
  const apply = (self: AnyFrame): AnyFrame =>
    new Query({ _tag: "Pivot", scope: Symbol(), exact: self[planKey].exact, input: self[planKey], options })
  return args.length === 1 ? apply : apply(args[0])
}

type Unpivot<C, N, V> = { readonly columns: C; readonly namesTo: N; readonly valuesTo: V }
type UnpivotRow<A, C extends keyof A, N extends string, V extends string> =
  Merge<Omit<A, C>, Readonly<Record<N, C> & Record<V, A[C]>>>

/** Emit one row for each selected column, preserving column order and remaining fields. */
export function unpivot<const C extends NonEmpty<string>, N extends string, V extends string>(options: Unpivot<C, N, V>):
  <A extends Record<C[number], unknown>, E, R>(self: Frame<A, E, R>) => Frame<UnpivotRow<A, C[number], N, V>, E, R>
export function unpivot<const C extends NonEmpty<string>, N extends string, V extends string, A extends Record<C[number], unknown>, E, R>(
  self: Frame<A, E, R>, options: Unpivot<C, N, V>,
): Frame<UnpivotRow<A, C[number], N, V>, E, R>
export function unpivot(...args: [UnpivotOptions] | [AnyFrame, UnpivotOptions]): PlanOrTransform {
  const config = args.length === 1 ? args[0] : args[1]
  const options = { ...config, columns: snapshotNames(config.columns) }
  const apply = (self: AnyFrame): AnyFrame =>
    new Query({ _tag: "Unpivot", scope: Symbol(), exact: self[planKey].exact, input: self[planKey], options })
  return args.length === 1 ? apply : apply(args[0])
}
