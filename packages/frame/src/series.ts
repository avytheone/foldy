import { Effect, Pipeable } from "effect"
import { dual } from "effect/Function"
import type { QuantileOptions } from "./agg.ts"
import type { FrameError } from "./errors.ts"
import { Executor } from "./executor.ts"
import type { Expr } from "./expr.ts"
import type { QuantileSpec } from "./internal/expression.ts"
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

function fromValues<A>(values: ReadonlyArray<A>): Series<A> {
  return new SeriesQuery({ _tag: "Values", values })
}

type Options = QuantileOptions & { readonly empty: "null" }
type Result<E, R> = Effect.Effect<number | null, E | FrameError, R | Executor>

const quantile: {
  (p: number, options: Options): <E, R>(self: Series<number | null, E, R>) => Result<E, R>
  <E, R>(self: Series<number | null, E, R>, p: number, options: Options): Result<E, R>
} = dual(3, <E, R>(self: Series<number | null, E, R>, p: number, options: Options) => {
  const spec: QuantileSpec = { p, method: options.method, empty: options.empty }
  return Executor.use(engine => engine.quantile(self[seriesPlan], spec)).pipe(Effect.withSpan("Series.quantile"))
})

export const Series = {
  /** Describe an array of values directly. Use `Frame.series` for a column of a frame. */
  fromValues,
  /** Estimate a quantile at probability p in [0, 1]. Set `empty: "null"` to handle no observations. */
  quantile,
} as const
