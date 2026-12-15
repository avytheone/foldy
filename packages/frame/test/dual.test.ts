import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Agg, Columns, Filter, Frame, Rows } from "@foldy/frame"

class Late extends Filter("test/Late", {
  requires: { delay: Schema.Number }, where: $ => $.delay.gt(5),
}) {}

const calls = Frame.fromRows([
  { id: 1, route: "a", delay: 3 },
  { id: 2, route: "b", delay: null },
  { id: 3, route: "a", delay: 9 },
  { id: 4, route: "b", delay: 7 },
])
const measured = Frame.requireValues(calls, "delay")

layer(Frame.local)("Data-first and data-last calls", it => {
  it.effect("builds the same plan and result for filters, groups, projections and ordering", () => Effect.gen(function*() {
    const late = Rows.where(measured, Late)
    const groups = Frame.groupBy(late, $ => ({ route: $.route }))
    const totals = Frame.summarize(groups, $ => ({ mean: Agg.mean($.delay) }))
    const ordered = Rows.orderBy(totals, $ => [$.route.desc()])
    const extra = Columns.derive(ordered, $ => ({ above: $.mean.gt(8) }))
    const direct = Columns.select(extra, $ => ({ route: $.route, above: $.above }))
    const piped = calls.pipe(
      Frame.requireValues("delay"),
      Rows.where(Late),
      Frame.groupBy($ => ({ route: $.route })),
      Frame.summarize($ => ({ mean: Agg.mean($.delay) })),
      Rows.orderBy($ => [$.route.desc()]),
      Columns.derive($ => ({ above: $.mean.gt(8) })),
      Columns.select($ => ({ route: $.route, above: $.above })),
    )
    expect(Frame.explain(direct)).toEqual(Frame.explain(piped))
    expect(yield* Frame.collect(direct)).toEqual([{ route: "b", above: false }, { route: "a", above: true }])
    const selected = Rows.where(direct, $ => $.above.eq(true))
    expect(yield* selected.pipe(Frame.collect)).toEqual([{ route: "a", above: true }])
  }))

  it.effect("resolves variadic fields, keys and positional selection without ambiguity", () => Effect.gen(function*() {
    const keys = Frame.distinct(measured, "route")
    expect(yield* Frame.collect(Frame.distinct(keys))).toEqual([{ route: "a" }, { route: "b" }])
    const last = Rows.dropDuplicates(measured, { by: ["route"], keep: "last" })
    const picked = Rows.takeAt(last, [1, 0, 1])
    expect(yield* Frame.collect(Rows.slice(picked, 1))).toEqual(yield* picked.pipe(Rows.slice(1), Frame.collect))
    expect(yield* Frame.collect(Rows.slice(picked, 0, 1))).toEqual(yield* Frame.collect(Frame.limit(picked, 1)))
    const exact = Frame.withArithmetic(measured, { mode: "exact-rational", inputs: "binary64-exact" })
    expect(Frame.explain(exact).requires).toContain("frame.exact-rational")
  }))

  it.effect("accepts the left input first for join and diff and captures keys immediately", () => Effect.gen(function*() {
    const before = Frame.fromRows([{ id: 1, value: 3 }])
    const after = Frame.fromRows([{ id: 1, value: 5 }])
    const key: ["id"] = ["id"]
    const compare: ["value"] = ["value"]
    const changes = Frame.diff(after, { key, compare })
    key.pop()
    compare.pop()
    const direct = Frame.diff(before, after, { key: ["id"], compare: ["value"] })
    expect(Frame.explain(before.pipe(changes))).toEqual(Frame.explain(direct))
    expect(yield* before.pipe(changes, Frame.collect)).toEqual([
      { kind: "changed", key: { id: 1 }, before: { value: 3 }, after: { value: 5 } },
    ])
    const names = Frame.fromRows([{ id: 1, name: "test" }])
    const options = { on: ["id"], how: "inner", cardinality: "one-to-one" } as const
    expect(yield* Frame.collect(Frame.join(after, names, options))).toEqual(yield* after.pipe(Frame.join(names, options), Frame.collect))
  }))

  it.effect("preserves keys and values through windows and reshaping", () => Effect.gen(function*() {
    const window = Frame.window(measured, {
      partitionBy: $ => [$.route],
      orderBy: $ => [$.id.asc()],
      derive: ($, w) => ({ previous: w.lag($.delay) }),
    })
    expect((yield* Frame.collect(window)).map(row => row.previous)).toEqual([null, 3, null])
    const wide = Frame.fromRows([{ id: 1, morning: 3, evening: 7 }])
    const narrow = Frame.unpivot(wide, { columns: ["morning", "evening"], namesTo: "shift", valuesTo: "delay" })
    const restore = Frame.pivot(narrow, {
      index: ["id"], columns: "shift", values: "delay", levels: ["morning", "evening"], fill: 0,
    })
    expect(yield* Frame.collect(restore)).toEqual(yield* Frame.collect(wide))
  }))
})
