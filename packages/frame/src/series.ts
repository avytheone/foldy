import { Effect, Pipeable } from "effect"
import { dual } from "effect/Function"
import type { QuantileOptions } from "./agg.ts"
import type { FrameError } from "./errors.ts"
import { Executor } from "./executor.ts"
import { type Expr, makeExpr } from "./expr.ts"
import { expressionNode, type QuantileSpec } from "./internal/expression.ts"
import type { Plan, SeriesPlan } from "./internal/plan.ts"

const seriesPlan = Symbol("Series.plan")

class SeriesQuery<out A, out E, out R> extends Pipeable.Class {
  readonly [seriesPlan]: SeriesPlan<A, E, R>

  constructor(plan: SeriesPlan<A, E, R>) {
    super()
    this[seriesPlan] = plan
  }
}

export type Series<A, E = never, R = never> = SeriesQuery<A, E, R>

export function columnSeries<A, E, R>(input: Plan<E, R>, expression: Expr<A>): Series<A, E, R> {
  return new SeriesQuery({ _tag: "Column", input, expression })
}

/** Describe an array of values as a lazy series. Use `Frame.series` for a column of a frame. */
export function fromValues<A>(values: ReadonlyArray<A>): Series<A> {
  return new SeriesQuery({ _tag: "Values", values })
}

type Options = QuantileOptions & { readonly empty: "null" }
type Result<E, R> = Effect.Effect<number | null, E | FrameError, R | Executor>
type GroupArgs = [value: Expr<number | null | undefined>, p: number, options: QuantileOptions]
type SeriesArgs<E, R> = [input: Series<number | null, E, R>, p: number, options: Options]

function onSeries<E, R>(args: GroupArgs | SeriesArgs<E, R>): args is SeriesArgs<E, R> {
  return args[0] instanceof SeriesQuery
}

/** Build a group quantile from an expression or run a quantile on a lazy series. */
export const quantile: {
  /** Select the nearest rank or interpolate within each group. No observations gives null. */
  (...args: GroupArgs): Expr<number | null, "group">
  /** Estimate a quantile of a series. Set `empty: "null"` to handle no observations. */
  (p: number, options: Options): <E, R>(self: Series<number | null, E, R>) => Result<E, R>
  <E, R>(...args: SeriesArgs<E, R>): Result<E, R>
} = dual(3, <E, R>(...args: GroupArgs | SeriesArgs<E, R>) => {
  if (onSeries(args)) {
    const [input, p, { method, empty }] = args
    const spec: QuantileSpec = { p, method, empty }
    return Executor.use(engine => engine.quantile(input[seriesPlan], spec)).pipe(Effect.withSpan("Frame.quantile"))
  }
  const [value, p, { method, empty = "null" }] = args
  return makeExpr<number | null, "group">({ _tag: "Aggregate", operator: "quantile", value: value[expressionNode], p, method, empty })
})
