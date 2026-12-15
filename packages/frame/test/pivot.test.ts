import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Agg, Columns, Frame, Rows } from "@foldy/frame"

interface Count {
  readonly route: string
  readonly kind: string | null
  readonly n: number | null
}

const sheet = { index: ["route"], columns: "kind", values: "n", levels: ["measured", "missing"], fill: 0 } as const

layer(Frame.local)("Night report columns", it => {
  it.effect("produces a status table that supports arithmetic and sorting", () => Effect.gen(function*() {
    const counts = Frame.fromRows([
      { route: "T7", kind: "measured" }, { route: "T7", kind: "measured" },
      { route: "M2", kind: "missing" }, { route: "M2", kind: "measured" },
    ]).pipe(
      Frame.groupBy($ => ({ route: $.route, kind: $.kind })),
      Frame.summarize(() => ({ n: Agg.count() })),
      Frame.pivot(sheet),
      Columns.derive($ => ({ total: $.measured.add($.missing) })),
      Rows.orderBy($ => [$.route.asc()]),
    )
    const rows = yield* Frame.collect(counts)
    expect(rows).toEqual([
      { route: "M2", measured: 1, missing: 1, total: 2 },
      { route: "T7", measured: 2, missing: 0, total: 2 },
    ])
    expect(Object.keys(rows[0]!)).toEqual(["route", "measured", "missing", "total"])
  }))

  it.effect("compares composite keys by value and preserves existing null and undefined cells with fill", () => Effect.gen(function*() {
    const code = { a: 1, b: 2 }
    const plan = Frame.fromRows([
      { route: "T7", code, trip: 9007199254740993n, kind: "missing", n: null },
      { route: "T7", code: { b: 2, a: 1 }, trip: 9007199254740993n, kind: "measured", n: undefined },
      { route: "T7", code, trip: 9007199254740992n, kind: "measured", n: 6 },
    ]).pipe(
      Frame.pivot({ ...sheet, index: ["trip", "code", "route"] }),
      Rows.orderBy($ => [$.trip.desc()]),
    )
    const rows = yield* Frame.collect(plan)
    expect(rows).toStrictEqual([
      { trip: 9007199254740993n, code, route: "T7", measured: undefined, missing: null },
      { trip: 9007199254740992n, code, route: "T7", measured: 6, missing: 0 },
    ])
    expect(Object.keys(rows[0]!)).toEqual(["trip", "code", "route", "measured", "missing"])
  }))

  it.effect("an empty index creates a single group only for nonempty input", () => Effect.gen(function*() {
    const pivot = Frame.pivot({ ...sheet, index: [] })
    const events = Frame.fromRows<Count>([{ route: "T7", kind: "missing", n: 2 }, { route: "M2", kind: "measured", n: 1 }])
    expect(yield* Frame.collect(events.pipe(pivot))).toEqual([{ measured: 1, missing: 2 }])
    expect(yield* Frame.collect(Frame.fromRows<Count>([]).pipe(pivot))).toEqual([])
  }))

  it.effect("allows the same column as index, category and value", () => Effect.gen(function*() {
    const plan = Frame.fromRows([{ kind: "measured" }, { kind: "missing" }]).pipe(
      Frame.pivot({ index: ["kind"], columns: "kind", values: "kind", levels: ["measured", "missing"], fill: null }),
      Rows.orderBy($ => [$.kind.asc()]),
    )
    expect(yield* Frame.collect(plan)).toEqual([
      { kind: "measured", measured: "measured", missing: null },
      { kind: "missing", measured: null, missing: "missing" },
    ])
  }))

  it.effect("retains output columns for an empty summary", () => Effect.gen(function*() {
    const counts = Frame.fromRows<Count>([]).pipe(Frame.pivot(sheet))
    const routes = Frame.fromRows([{ route: "T7" }])
    const report = routes.pipe(Frame.join(counts, { on: ["route"], how: "left", cardinality: "many-to-one" }))
    expect(yield* Frame.collect(report)).toEqual([{ route: "T7", measured: null, missing: null }])
  }))

  it.effect("treats __proto__ and constructor as own columns", () => Effect.gen(function*() {
    const plan = Frame.fromRows([
      { ["__proto__"]: "T7", kind: "constructor", n: 2 },
    ]).pipe(Frame.pivot({ ...sheet, index: ["__proto__"], levels: ["constructor", "other"] }))
    const [row] = yield* Frame.collect(plan)
    expect(row).toStrictEqual({ ["__proto__"]: "T7", constructor: 2, other: 0 })
    expect(Object.getPrototypeOf(row)).toBe(Object.prototype)
    const transposed = Frame.fromRows([
      { constructor: "T7", kind: "__proto__", n: 2 },
    ]).pipe(Frame.pivot({ ...sheet, index: ["constructor"], levels: ["__proto__", "other"] }))
    const [other] = yield* Frame.collect(transposed)
    expect(other).toStrictEqual({ constructor: "T7", ["__proto__"]: 2, other: 0 })
    expect(Object.getPrototypeOf(other)).toBe(Object.prototype)
  }))

  it.effect("check and collect reject invalid shapes before reading", () => Effect.gen(function*() {
    let reads = 0
    const source = Frame.fromRows<Count>([{ route: "T7", kind: "measured", get n() { reads++; return 1 } }], {
      schema: Schema.Struct({ route: Schema.String, kind: Schema.NullOr(Schema.String), n: Schema.NullOr(Schema.Number) }),
    })
    yield* Frame.check(source.pipe(Frame.pivot(sheet)))
    for (const override of [
      { index: ["route", "route"] }, { levels: ["missing", "missing"] }, { levels: ["route"] },
      { index: ["typo"] }, { columns: "typo" }, { values: "typo" },
      { levels: [] }, { levels: [1] }, { index: null }, { fill: {} },
    ]) {
      // JavaScript can call the builder even when TypeScript would reject these options.
      const plan = source.pipe(Frame.pivot({ ...sheet, ...override } as typeof sheet))
      expect((yield* Effect.flip(Frame.check(plan)))._tag).toBe("InvalidPlan")
      expect((yield* Effect.flip(Frame.collect(plan)))._tag).toBe("InvalidPlan")
    }
    expect(reads).toBe(0)
  }))

  it.effect("reports unknown categories and duplicate cells as data errors", () => Effect.gen(function*() {
    for (const rows of [
      [{ route: "T7", kind: "unexpected", n: 1 }],
      [{ route: "T7", kind: null, n: 1 }],
      [Object.assign(Object.create({ kind: "measured" }) as Count, { route: "T7", n: 1 })],
      [{ route: "T7", kind: "measured", n: 1 }, { route: "T7", kind: "measured", n: 1 }],
      [{ route: "T7", kind: "measured", n: null }, { route: "T7", kind: "measured", n: null }],
    ]) {
      const plan = Frame.fromRows<Count>(rows).pipe(Frame.pivot(sheet))
      yield* Frame.check(plan)
      expect((yield* Effect.flip(Frame.collect(plan)))._tag).toBe("DataViolation")
    }
  }))
})
