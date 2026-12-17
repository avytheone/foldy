import { Context, type Effect } from "effect"
import { expectTypeOf } from "vitest"
import { Frame } from "@foldy/frame"

class Feed extends Context.Service<Feed, string>()("test/series/Feed") { }

export function seriesContract(input: Frame<{ n: number | null; label: string }, "read-error", Feed>) {
  const options = { method: "nearestRank", empty: "null" } as const
  const grouped = Frame.quantile(Frame.literal(1), 0.5, options)
  expectTypeOf(grouped).toEqualTypeOf<Frame.Expr<number | null, "group">>()
  // @ts-expect-error A group quantile requires a row expression.
  Frame.quantile(grouped, 0.5, options)
  const column = Frame.series(input, $ => $.n)
  expectTypeOf(column).toEqualTypeOf<Frame.Series<number | null, "read-error", Feed>>()
  expectTypeOf(Frame.quantile(column, 0.9, options)).toEqualTypeOf<Effect.Effect<number | null, "read-error" | Frame.Failure, Feed | Frame.Executor>>()
  expectTypeOf(Frame.quantile(Frame.fromValues([1, 4]), 0.5, options)).toEqualTypeOf<Effect.Effect<number | null, Frame.Failure, Frame.Executor>>()
  // @ts-expect-error Numeric quantiles reject text columns.
  Frame.quantile(Frame.series(input, $ => $.label), 1, options)
  // @ts-expect-error Empty input requires an explicit policy.
  Frame.quantile(column, 0.5, { method: "linear" })
  // @ts-expect-error A column requires a row expression.
  Frame.series(input, $ => Frame.sum($.n))
  // @ts-expect-error Grouping has no output rows before summarize.
  Frame.series(input.pipe(Frame.groupBy($ => ({ label: $.label }))), () => Frame.literal(1))
}
