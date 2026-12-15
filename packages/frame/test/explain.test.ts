import { expect, layer } from "@effect/vitest"
import { Agg, Columns, type Expr, Frame, Rows, type PlanView } from "@foldy/frame"
import { Effect, Schema } from "effect"
import { test } from "vitest"

const root = (view: PlanView) => view.nodes.find(node => node.id === view.root)!

test("reports decoded column names without reading rows or checking values", () => {
  const schema = Schema.Struct({
    id: Schema.String,
    note: Schema.optionalKey(Schema.String),
  }).pipe(Schema.encodeKeys({ note: "raw_note" })).check(Schema.makeFilter(() => {
    throw new Error("explain must not decode rows")
  }))
  const row = new Proxy({ id: "hidden-row-value" }, {
    ownKeys() { throw new Error("explain must not enumerate row fields") },
    get() { throw new Error("explain must not read row fields") },
  })
  const rows = [row]
  const closed = Frame.explain(Frame.fromRows(rows, { schema }))
  expect(root(closed)).toMatchObject({ kind: "fromRows", inputs: [], fields: ["id", "note"] })
  expect(root(Frame.explain(Frame.fromRows(rows))).fields).toEqual([])
  expect(root(Frame.explain(Frame.fromRows(rows, { schema: Schema.Struct({}) }))).fields).toEqual([])
  const open = Schema.StructWithRest(Schema.Struct({ id: Schema.String }), [Schema.Record(Schema.String, Schema.String)])
  expect(root(Frame.explain(Frame.fromRows([{ id: "visible", secretField: "secret" }], { schema: open }))).fields)
    .toEqual(["id"])
})

test("preserves shared inputs and ordered repeated concat references without exposing values", () => {
  const source = Frame.fromRows([{ id: 1, note: "hidden-row-value" }])
  const shared = source.pipe(Rows.where($ => $.note.eq("hidden-filter-literal")))
  const select = Columns.select<{ readonly id: number }, { readonly trip: Expr<number> }>($ => ({ trip: $.id }))
  const first = shared.pipe(select)
  const second = shared.pipe(select)
  const report = Frame.concat(first, second, first)
  const view = Frame.explain(report)
  const [rows, filter, left, right, concat] = view.nodes
  expect(view.nodes.map(({ kind, fields }) => [kind, fields])).toEqual([
    ["fromRows", []], ["filter", []], ["select", ["trip"]], ["select", ["trip"]], ["concat", ["trip"]],
  ])
  expect(filter?.inputs).toEqual([rows?.id])
  expect(left?.inputs).toEqual([filter?.id])
  expect(right?.inputs).toEqual([filter?.id])
  expect(left?.id).not.toBe(right?.id)
  expect(concat?.inputs).toEqual([left?.id, right?.id, left?.id])
  expect(view.root).toBe(concat?.id)
  expect(view.requires).toEqual(["frame.fromRows", "frame.filter", "frame.select", "frame.concat"])
  expect(Frame.explain(report)).toEqual(view)
  expect(JSON.stringify(view)).not.toMatch(/hidden-|\b(note|elapsed|duration)\b/)
})

test("shows grouping, window and aggregate requirements and a separate arithmetic node", () => {
  const source = Frame.fromRows([], { schema: Schema.Struct({ station: Schema.String, delay: Schema.Number }) })
  const grouped = source.pipe(
    Frame.window({
      partitionBy: $ => [$.station],
      orderBy: $ => [$.delay.asc()],
      derive: ($, window) => ({ previous: window.lag($.delay), prior: window.lag($.delay) }),
    }),
    Frame.requireValues("previous"),
    Frame.groupBy($ => ({ route: $.station })),
  )
  const first = grouped.pipe(Frame.summarize($ => ({ mean: Agg.mean($.previous).add(Agg.mean($.prior)) })))
  const second = grouped.pipe(Frame.summarize($ => ({ mean: Agg.mean($.delay) })))
  const report = Frame.concat(first, second).pipe(Rows.orderBy($ => [$.route.asc()]))
  const precise = report.pipe(Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }))
  const view = Frame.explain(precise)
  const nodes = view.nodes
  expect(nodes.map(({ kind, fields }) => [kind, fields])).toEqual([
    ["fromRows", ["station", "delay"]],
    ["window", ["station", "delay", "previous", "prior"]],
    ["requireValues", ["station", "delay", "previous", "prior"]],
    ["groupBy", ["route"]],
    ["summarize", ["route", "mean"]],
    ["summarize", ["route", "mean"]],
    ["concat", ["route", "mean"]],
    ["orderBy", ["route", "mean"]],
    ["withArithmetic", ["route", "mean"]],
  ])
  expect(nodes[4]?.inputs).toEqual([nodes[3]?.id])
  expect(nodes[5]?.inputs).toEqual([nodes[3]?.id])
  expect(root(view).inputs).toEqual([nodes[7]?.id])
  expect(view.requires).toEqual(expect.arrayContaining([
    "frame.window", "window.lag", "frame.groupBy", "frame.summarize", "agg.mean", "frame.withArithmetic", "frame.exact-rational",
  ]))
  expect(view.requires).toEqual([...new Set(view.requires)])
  expect(Frame.explain(report).requires).not.toContain("frame.exact-rational")
})

test("reports fields for reordering, projection and joins even around invalid steps", () => {
  const events = Frame.fromRows([], { schema: Schema.Struct({ id: Schema.String, day: Schema.String, minutes: Schema.Number }) })
  const directory = Frame.fromRows([], { schema: Schema.Struct({ id: Schema.String, zone: Schema.String }) })
  const before = events.pipe(
    Frame.pivot({ index: ["id"], columns: "day", values: "minutes", levels: ["mon", "tue"], fill: null }),
    Frame.unpivot({ columns: ["mon", "tue"], namesTo: "weekday", valuesTo: "minutes" }),
    Frame.distinct("id", "minutes"),
    Frame.join(directory, { on: ["id"], how: "left", cardinality: "many-to-one" }),
  )
  const after = before.pipe(Columns.derive($ => ({ minutes: $.minutes, matched: $.zone.isNotNull() })), Frame.limit(-1))
  const view = Frame.explain(Frame.diff(before, after, { key: ["id"], compare: ["minutes"] }))
  expect(view.nodes.map(({ kind, fields }) => [kind, fields])).toEqual([
    ["fromRows", ["id", "day", "minutes"]], ["pivot", ["id", "mon", "tue"]],
    ["unpivot", ["id", "weekday", "minutes"]], ["distinct", ["id", "minutes"]],
    ["fromRows", ["id", "zone"]], ["join", ["id", "minutes", "zone"]],
    ["derive", ["id", "minutes", "zone", "matched"]], ["limit", ["id", "minutes", "zone", "matched"]],
    ["diff", ["kind", "key", "before", "after"]],
  ])
  expect(view.nodes[5]?.inputs).toEqual([view.nodes[3]?.id, view.nodes[4]?.id])
  expect(root(view).inputs).toEqual([view.nodes[5]?.id, view.nodes[7]?.id])
  expect(root(Frame.explain(Frame.concat(before, after))).fields).toEqual(["id", "minutes", "zone", "matched"])
})

test("retains dependencies in deep pipelines without recursive traversal", () => {
  let report = Frame.fromRows([{ id: 1 }])
  const limit = Frame.limit(1)
  for (let i = 0; i < 20_000; i++) report = limit(report)
  const view = Frame.explain(report)
  expect(view.nodes.length).toBe(20_001)
  expect(root(view)).toBe(view.nodes.at(-1))
  expect(view.nodes.every((node, index) => index === 0
    ? node.kind === "fromRows" && node.inputs.length === 0
    : node.kind === "limit" && node.inputs.length === 1 && node.inputs[0] === view.nodes[index - 1]?.id)).toBe(true)
})

layer(Frame.local)("Snapshot plans", it => {
  it.effect("describes a closed snapshot as a standalone source with known fields", () => Effect.gen(function*() {
    const rows = Frame.fromRows([{ id: "a", label: "hidden-snapshot-value" }])
    const snapshot = yield* Effect.scoped(Frame.materialize(rows.pipe(Frame.limit(0))))
    const view = Frame.explain(snapshot.pipe(Columns.select($ => ({ name: $.label }))))
    expect(view.nodes.map(({ kind, fields }) => [kind, fields])).toEqual([
      ["materialize", ["id", "label"]], ["select", ["name"]],
    ])
    expect(view.nodes[0]?.inputs).toEqual([])
    expect(root(view).inputs).toEqual([view.nodes[0]?.id])
    expect(view.requires).toEqual(["frame.materialize", "frame.select"])
  }))
})
