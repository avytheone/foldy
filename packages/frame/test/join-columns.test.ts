import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Agg, Columns, Frame, Rows } from "@foldy/frame"
import { test } from "vitest"
import { schemaColumns } from "../src/internal/table.ts"

const arrivals = Frame.fromRows([{ route: "T7", id: "a" }])
const joinOptions = { on: ["route"], how: "left", cardinality: "many-to-one" } as const

test("discovers decoded names from checked schemas, classes and suspended branches", () => {
  const unused = Symbol()
  const branch = Schema.Struct({
    route: Schema.String,
    label: Schema.optionalKey(Schema.NullOr(Schema.String)),
    7: Schema.Number,
    [unused]: Schema.suspend((): typeof Schema.String => { throw new Error("field type traversal is unnecessary") }),
  }).pipe(Schema.encodeKeys({ route: "route_code" })).check(
    Schema.makeFilter(() => { throw new Error("unexpected validation") }),
  )
  class Platform extends Schema.Class<Platform>("Platform")({ route: Schema.String, platform: Schema.Number }) { }
  const shape = Schema.suspend(() => Schema.Union([branch, Platform.check(Schema.makeFilter(() => undefined))]))
  expect(schemaColumns(shape.ast)).toEqual(new Set(["route", "label", "7", "platform"]))
})

test("discovers literal record keys while keeping open branches unknown", () => {
  const closed = Schema.Record(Schema.Literals(["label", "platform"]), Schema.String)
  const open = Schema.Record(Schema.String, Schema.String)
  expect(schemaColumns(closed.ast)).toEqual(new Set(["label", "platform"]))
  expect(schemaColumns(Schema.Union([closed, open]).ast)).toBeUndefined()
  expect(schemaColumns(Schema.Struct({}).ast)).toBeUndefined()
  expect(schemaColumns(Schema.instanceOf(class { label = "" }).ast)).toBeUndefined()
})

layer(Frame.local)("Right-hand columns", it => {
  it.effect("uses projection names without rows or a schema and discards old names", () => Effect.gen(function*() {
    const right = Frame.fromRows<{ id: string; code: string; name: string }>([]).pipe(
      Columns.select($ => ({ route: $.code, label: $.name })),
    )
    const report = arrivals.pipe(Frame.join(right, joinOptions))
    yield* Frame.check(report)
    expect(yield* Frame.collect(report)).toEqual([{ route: "T7", id: "a", label: null }])
  }))

  it.effect("preserves and extends fields through windows and derive even after filtering all rows", () => Effect.gen(function*() {
    const right = Frame.fromRows([{ route: "M2", platform: 3 }]).pipe(
      Rows.where($ => $.route.eq("T7")),
      Columns.derive($ => ({ reserve: $.platform.add(1) })),
      Frame.window({
        partitionBy: $ => [$.route], frame: "whole-partition", derive: ($, w) => ({ top: w.max($.reserve) }),
      }),
    )
    const report = arrivals.pipe(Frame.join(right, joinOptions))
    expect(yield* Frame.collect(report)).toEqual([{ route: "T7", id: "a", platform: null, reserve: null, top: null }])
  }))

  it.effect("retains group keys in an empty summary and replaces a matching key with a measure", () => Effect.gen(function*() {
    const right = Frame.fromRows<{ id: string; code: string; category: string }>([]).pipe(
      Frame.groupBy($ => ({ route: $.code, size: $.category })),
      Frame.summarize(() => ({ size: Agg.count() })),
    )
    const report = arrivals.pipe(Frame.join(right, joinOptions))
    yield* Frame.check(report)
    expect(yield* Frame.collect(report)).toEqual([{ route: "T7", id: "a", size: null }])
  }))

  it.effect("discovers a field on the second row without invoking its getter", () => Effect.gen(function*() {
    const rows: ReadonlyArray<{ route: string; label?: string }> = [
      { route: "M2" },
      { route: "M3", get label(): string { throw new Error("unexpected access to a filtered value") } },
    ]
    const right = Frame.fromRows(rows).pipe(Rows.where($ => $.route.eq("T7")))
    const report = arrivals.pipe(Frame.join(right, joinOptions))
    expect(yield* Frame.collect(report)).toEqual([{ route: "T7", id: "a", label: null }])
  }))

  it.effect("uses declared optional fields in closed schemas and discovers open fields from rows", () => Effect.gen(function*() {
    const closed = Schema.Struct({ route: Schema.String, label: Schema.optionalKey(Schema.String) })
    const declared = Frame.fromRows([{ route: "M2" }], { schema: closed })
    const open = Schema.StructWithRest(Schema.Struct({ route: Schema.String }), [Schema.Record(Schema.String, Schema.String)])
    const observed = Frame.fromRows([{ route: "M2", label: "Circle Line" }], { schema: open })
    for (const right of [declared, observed]) {
      const report = arrivals.pipe(Frame.join(right, joinOptions))
      yield* Frame.check(report)
      expect(yield* Frame.collect(report)).toEqual([{ route: "T7", id: "a", label: null }])
    }
  }))
})
