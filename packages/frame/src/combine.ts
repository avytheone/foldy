import type { Frame } from "./index.ts"
import type { DiffOptions, JoinOptions } from "./internal/plan.ts"
import { type AnyFrame, type PlanOrTransform, planKey, Query } from "./internal/query.ts"
import { type Merge, type NonEmpty, snapshotNames } from "./internal/options.ts"

type Name<A> = Extract<keyof A, string>
type CommonName<A, B> = Name<A> & keyof B
type HasKeys<A, K> = [K] extends [keyof A] ? unknown : never

type JoinResult<A, B, K, How> = How extends "semi" | "anti" ? A : Merge<{
  [P in keyof B as Exclude<P, K | symbol>]: B[P] | (How extends "left" ? null : never)
}, A>
type JoinOn<K, How> = { readonly on: K; readonly how: How; readonly cardinality: JoinOptions["cardinality"] }

/** Match shared keys and check cardinality. Semi and anti retain only left rows, once per occurrence. */
export function join<B extends object, BE, BR, const K extends NonEmpty<Name<B>>, How extends JoinOptions["how"]>(
  right: Frame<B, BE, BR>, options: JoinOn<K, How>,
): <A extends object, E, R>(left: Frame<A, E, R> & HasKeys<A, K[number]>) =>
  Frame<JoinResult<A, B, K[number], How>, E | BE, R | BR>
export function join<A extends object, B extends object, E, R, BE, BR,
  const K extends NonEmpty<CommonName<A, B>>, How extends JoinOptions["how"]>(
  left: Frame<A, E, R>, right: Frame<B, BE, BR>, options: JoinOn<K, How>,
): Frame<JoinResult<A, B, K[number], How>, E | BE, R | BR>
export function join(...args: [AnyFrame, JoinOptions] | [AnyFrame, AnyFrame, JoinOptions]): PlanOrTransform {
  const [right, config] = args.length === 2 ? args : [args[1], args[2]] as const
  // Capture join options now, even when the left frame arrives later via pipe.
  const options = { on: snapshotNames(config.on), how: config.how, cardinality: config.cardinality }
  const apply = (left: AnyFrame): AnyFrame => new Query({
    _tag: "Join", scope: Symbol(), left: left[planKey], right: right[planKey], options,
    exact: left[planKey].exact || right[planKey].exact,
  })
  return args.length === 2 ? apply : apply(args[0])
}

/** Append compatible frames in argument order, preserving repeated rows. Call `Frame.concat(a, b)` directly. */
export function concat<const T extends NonEmpty<AnyFrame>>(...frames: T):
  Frame<Frame.Row<T[number]>, Frame.Error<T[number]>, Frame.Services<T[number]>>
export function concat(...frames: ReadonlyArray<AnyFrame>): AnyFrame {
  const inputs = frames.map(frame => frame[planKey])
  return new Query({ _tag: "Concat", scope: Symbol(), exact: inputs.some(input => input.exact), inputs })
}

export type DiffRow<Key extends object, Before extends object, After extends object = Before> =
  | { readonly kind: "added"; readonly key: Key; readonly before: null; readonly after: After }
  | { readonly kind: "removed"; readonly key: Key; readonly before: Before; readonly after: null }
  | { readonly kind: "changed"; readonly key: Key; readonly before: Before; readonly after: After }

type DiffKey<A, K> = { [P in Extract<K, keyof A>]-?: NonNullable<A[P]> }
type Difference<A, B, K, C> = DiffRow<
  DiffKey<A, K> | DiffKey<B, K>, Pick<A, Extract<C, keyof A>>, Pick<B, Extract<C, keyof B>>
>
type Compare<K, C> = { readonly key: K; readonly compare: C }

/** Emit added, removed and changed rows. In a pipeline, the input is the previous version. */
export function diff<B extends object, BE, BR, const K extends NonEmpty<Name<B>>, const C extends ReadonlyArray<Name<B>>>(
  after: Frame<B, BE, BR>, options: Compare<K, C>,
): <A extends object, E, R>(before: Frame<A, E, R> & HasKeys<A, K[number] | C[number]>) =>
  Frame<Difference<A, B, K[number], C[number]>, E | BE, R | BR>
export function diff<A extends object, B extends object, AE, AR, BE, BR,
  const K extends NonEmpty<CommonName<A, B>>, const C extends ReadonlyArray<CommonName<A, B>>>(
  before: Frame<A, AE, AR>, after: Frame<B, BE, BR>, options: Compare<K, C>,
): Frame<Difference<A, B, K[number], C[number]>, AE | BE, AR | BR>
export function diff(...args: [AnyFrame, DiffOptions] | [AnyFrame, AnyFrame, DiffOptions]): PlanOrTransform {
  const [after, config] = args.length === 2 ? args : [args[1], args[2]] as const
  const options = { key: snapshotNames(config.key), compare: snapshotNames(config.compare) }
  const apply = (before: AnyFrame): AnyFrame => new Query({
    _tag: "Diff", scope: Symbol(), before: before[planKey], after: after[planKey], options,
    exact: before[planKey].exact || after[planKey].exact,
  })
  return args.length === 2 ? apply : apply(args[0])
}
