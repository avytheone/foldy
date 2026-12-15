import { Context, type Effect } from "effect"
import { expectTypeOf } from "vitest"
import { Agg, Expr, Frame, Series, type Executor, type FrameError } from "@foldy/frame"

class Feed extends Context.Service<Feed, string>()("test/series/Feed") { }

export function seriesContract(input: Frame<{ n: number | null; label: string }, "read-error", Feed>) {
  const options = { method: "nearestRank", empty: "null" } as const
  const column = Frame.series(input, $ => $.n)
  expectTypeOf(column).toEqualTypeOf<Series<number | null, "read-error", Feed>>()
  expectTypeOf(Series.quantile(column, 0.9, options)).toEqualTypeOf<Effect.Effect<number | null, "read-error" | FrameError, Feed | Executor>>()
  expectTypeOf(Series.quantile(Series.fromValues([1, 4]), 0.5, options)).toEqualTypeOf<Effect.Effect<number | null, FrameError, Executor>>()
  // @ts-expect-error Numeric quantiles reject text columns.
  Series.quantile(Frame.series(input, $ => $.label), 1, options)
  // @ts-expect-error Empty input requires an explicit policy.
  Series.quantile(column, 0.5, { method: "linear" })
  // @ts-expect-error A column requires a row expression.
  Frame.series(input, $ => Agg.sum($.n))
  // @ts-expect-error Grouping has no output rows before summarize.
  Frame.series(input.pipe(Frame.groupBy($ => ({ label: $.label }))), () => Expr.literal(1))
}
