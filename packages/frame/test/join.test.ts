import { expect, layer } from "@effect/vitest"
import { Context, Effect, Option, Schema } from "effect"
import { Agg, Columns, Frame, Rows, type JoinCardinality } from "@foldy/frame"

const journal = Frame.fromRows([
  { id: "a", route: "M2" }, { id: "b", route: "T7" }, { id: "c", route: "M2" }, { id: "d", route: null },
])
const directory = Frame.fromRows([
  { code: "M2", label: "Circle Line" }, { code: null, label: "Missing code" },
]).pipe(Columns.select($ => ({ route: $.code, label: $.label })))

layer(Frame.local)("Joining frames", it => {
  it.effect("keeps unlabeled records in a left join and only matches in an inner join", () => Effect.gen(function*() {
    const left = journal.pipe(Frame.join(directory, { on: ["route"], how: "left", cardinality: "many-to-one" }))
    expect(yield* Frame.collect(left)).toEqual([
      { id: "a", route: "M2", label: "Circle Line" }, { id: "b", route: "T7", label: null },
      { id: "c", route: "M2", label: "Circle Line" }, { id: "d", route: null, label: null },
    ])
    const inner = journal.pipe(Frame.join(directory, { on: ["route"], how: "inner", cardinality: "many-to-one" }),
      Frame.groupBy($ => ({ label: $.label })), Frame.summarize(() => ({ arrivals: Agg.count() })))
    expect(yield* Frame.collect(inner)).toEqual([{ label: "Circle Line", arrivals: 2 }])
  }))

  it.effect("returns every matching pair for many-to-many joins", () => Effect.gen(function*() {
    const labels = Frame.fromRows([{ route: "M2", lang: "ru" }, { route: "M2", lang: "en" }])
    const report = journal.pipe(Frame.join(labels, { on: ["route"], how: "inner", cardinality: "many-to-many" }),
      Columns.select($ => ({ id: $.id, lang: $.lang })))
    expect(yield* Frame.collect(report)).toEqual([
      { id: "a", lang: "ru" }, { id: "a", lang: "en" }, { id: "c", lang: "ru" }, { id: "c", lang: "en" },
    ])
  }))

  it.effect("checks uniqueness on every constrained side even under output limits", () => Effect.gen(function*() {
    const left = Frame.fromRows([{ k: 0, id: "a" }, { k: 1, id: "b" }, { k: 1, id: "c" }])
    const right = Frame.fromRows([{ k: 0, label: "x" }, { k: 2, label: "y" }, { k: 2, label: "y" }])
    for (const cardinality of ["many-to-one", "one-to-many", "one-to-one"] as const) {
      const report = left.pipe(Frame.join(right, { on: ["k"], how: "inner", cardinality }))
      yield* Frame.check(report)
      expect((yield* Effect.flip(Frame.preview(report, { rows: 1 })))._tag).toBe("DataViolation")
      expect((yield* Effect.flip(Frame.collect(report.pipe(Frame.limit(0)))))._tag).toBe("DataViolation")
    }
  }))

  it.effect("retains column names for declared empty and filtered lookups", () => Effect.gen(function*() {
    const shape = Schema.Struct({ route: Schema.String, label: Schema.String })
    const empty = Frame.fromRows([], { schema: shape })
    const filtered = Frame.fromRows([{ route: "M2", label: "Circle Line" }]).pipe(Rows.where($ => $.route.eq("T7")))
    for (const right of [empty, filtered]) {
      const report = journal.pipe(Frame.limit(1), Frame.join(right, { on: ["route"], how: "left", cardinality: "many-to-one" }))
      expect(yield* Frame.collect(report)).toEqual([{ id: "a", route: "M2", label: null }])
    }
  }))

  it.effect("supports queries on both sides and feeds the result into another join", () => Effect.gen(function*() {
    const counts = journal.pipe(Frame.groupBy($ => ({ route: $.route })), Frame.summarize(() => ({ trips: Agg.count() })))
    const enabled = directory.pipe(Rows.where($ => $.route.isNotNull()))
    const scheduled = Frame.fromRows([{ route: "T7", expected: 3 }, { route: "M2", expected: 4 }])
    const plan = scheduled.pipe(
      Frame.join(counts.pipe(Frame.join(enabled, { on: ["route"], how: "left", cardinality: "one-to-one" })),
        { on: ["route"], how: "inner", cardinality: "one-to-one" }),
      Columns.derive($ => ({ missing: $.expected.sub($.trips) })), Rows.orderBy($ => [$.route.asc()]),
    )
    const read = Frame.collect(plan)
    const expected = [
      { route: "M2", expected: 4, trips: 2, label: "Circle Line", missing: 2 },
      { route: "T7", expected: 3, trips: 1, label: null, missing: 2 },
    ]
    expect(yield* read).toEqual(expected)
    expect(yield* read).toEqual(expected)
  }))

  it.effect("captures join options before caller mutations", () => Effect.gen(function*() {
    const on: ["route"] = ["route"]
    const options = { on, how: "left" as "left" | "inner", cardinality: "many-to-one" as JoinCardinality }
    const addLabel = Frame.join(directory, options)
    on.pop()
    options.how = "inner"
    options.cardinality = "one-to-one"
    const report = journal.pipe(addLabel, Rows.where($ => $.label.isNull()))
    expect((yield* Frame.collect(report)).map(row => row.id)).toEqual(["b", "d"])
  }))

  it.effect("checks without input services and acquires both when running", () => Effect.gen(function*() {
    class JournalPrefix extends Context.Service<JournalPrefix, string>()("join/test/JournalPrefix") { }
    class DirectoryPrefix extends Context.Service<DirectoryPrefix, string>()("join/test/DirectoryPrefix") { }
    const prefixed = <R>(prefix: Effect.Effect<string, never, R>) => Schema.String.pipe(
      Schema.middlewareDecoding(decode => Effect.gen(function*() {
        const text = yield* decode
        const tag = yield* prefix
        return Option.map(text, value => tag + value)
      })),
    )
    const left = Frame.fromRows([{ k: 1, id: "a" }], { schema: Schema.Struct({ k: Schema.Number, id: prefixed(JournalPrefix) }) })
    const right = Frame.fromRows([{ k: 1, label: "x" }], { schema: Schema.Struct({ k: Schema.Number, label: prefixed(DirectoryPrefix) }) })
    const plan = left.pipe(Frame.join(right, { on: ["k"], how: "inner", cardinality: "one-to-one" }))
    yield* Frame.check(plan)
    const read = Frame.collect(plan)
    for (const [a, b] of [["1:", "2:"], ["3:", "4:"]] as const) {
      const rows = yield* read.pipe(Effect.provideService(JournalPrefix, a), Effect.provideService(DirectoryPrefix, b))
      expect(rows).toEqual([{ k: 1, id: a + "a", label: b + "x" }])
    }
  }))

  it.effect("validates both branches before reading and exposes decoding failures even with no output", () => Effect.gen(function*() {
    const broken = Frame.fromRows([{ k: NaN }], { schema: Schema.Struct({ k: Schema.Finite }) })
    const valid = Frame.fromRows([{ k: 0 }])
    const options = { on: ["k"], how: "left", cardinality: "one-to-one" } as const
    const invalidPlan = broken.pipe(Frame.join(valid.pipe(Frame.limit(-1)), options))
    expect((yield* Effect.flip(Frame.collect(invalidPlan)))._tag).toBe("InvalidPlan")
    for (const plan of [broken.pipe(Frame.join(valid, options)), valid.pipe(Frame.join(broken, options))]) {
      yield* Frame.check(plan)
      expect(yield* Effect.flip(Frame.preview(plan, { rows: 0 }))).toBeInstanceOf(Schema.SchemaError)
    }
  }))
})
