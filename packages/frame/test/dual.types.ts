import { Context } from "effect"
import { Agg, Columns, Frame, Rows } from "@foldy/frame"
import { expectTypeOf } from "vitest"

class Feed extends Context.Service<Feed, string>()("test/dual/Feed") {}
type Report<A extends object> = Frame<A, "offline", Feed>
type Arrival = { readonly route: string; readonly delay: number | null }

export function direct(input: Report<Arrival>) {
  const clean = Frame.requireValues(input, "delay")
  const late = Rows.where(clean, $ => $.delay.gt(5))
  const keys = Frame.distinct(late, "route")
  expectTypeOf(keys).toEqualTypeOf<Report<Pick<Arrival, "route">>>()
  expectTypeOf(Frame.distinct(late)).toEqualTypeOf<typeof clean>()
  expectTypeOf(Rows.dropDuplicates(late, { by: ["route"] })).toEqualTypeOf<typeof clean>()
  expectTypeOf(Rows.takeAt(late, [1, 0])).toEqualTypeOf<typeof clean>()
  const ordered = Rows.orderBy(late, $ => [$.delay.desc()])
  const derived = Columns.derive(ordered, $ => ({ seconds: $.delay.mul(60) }))
  const selected = Columns.select(derived, $ => ({ route: $.route, seconds: $.seconds }))
  expectTypeOf(selected).toEqualTypeOf<Report<{ readonly route: string; readonly seconds: number }>>()
  const grouped = Frame.groupBy(selected, $ => ({ route: $.route }))
  const totals = Frame.summarize(grouped, $ => ({ seconds: Agg.mean($.seconds) }))
  expectTypeOf(Frame.limit(Rows.slice(totals, 1), 2)).toEqualTypeOf<typeof totals>()
  expectTypeOf<Frame.Row<typeof totals>["seconds"]>().toEqualTypeOf<number | null>()
  const window = Frame.window(late, {
    partitionBy: $ => [$.route], frame: "whole-partition", derive: ($, w) => ({ latest: w.max($.delay) }),
  })
  expectTypeOf<Frame.Row<typeof window>["latest"]>().toEqualTypeOf<number | null>()
  const wide = Frame.pivot(late, { index: [], columns: "route", values: "delay", levels: ["A", "B"], fill: 0 })
  expectTypeOf(wide).toEqualTypeOf<Report<{ readonly A: number; readonly B: number }>>()
  const narrow = Frame.unpivot(wide, { columns: ["A", "B"], namesTo: "route", valuesTo: "delay" })
  expectTypeOf(narrow).toEqualTypeOf<Report<{ readonly route: "A" | "B"; readonly delay: number }>>()

  // @ts-expect-error Unknown column.
  Frame.requireValues(input, "time")
  // @ts-expect-error A direct call still requires valid keys.
  Rows.dropDuplicates(input, { by: ["other"] })
  // @ts-expect-error Unknown column.
  Frame.distinct(input, "time")
  // @ts-expect-error The condition must be boolean.
  Rows.where(input, $ => $.delay)
  // @ts-expect-error At least one key is required.
  Rows.orderBy(input, () => [])
  // @ts-expect-error The projection removes delay.
  Columns.select(selected, $ => ({ delay: $.delay }))
  // @ts-expect-error Rows become available after summarizing a group.
  Rows.slice(grouped, 0)
  // @ts-expect-error A summary requires aggregates.
  Frame.summarize(grouped, $ => ({ seconds: $.seconds }))
  // @ts-expect-error Level names must be strings.
  Frame.pivot(late, { index: [], columns: "delay", values: "route", levels: ["A"], fill: null })
  // @ts-expect-error There is no third column.
  Frame.unpivot(wide, { columns: ["A", "C"], namesTo: "route", valuesTo: "delay" })
}
