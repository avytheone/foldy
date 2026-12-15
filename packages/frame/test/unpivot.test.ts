import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Frame, Rows } from "@foldy/frame"

const options = { columns: ["morning", "evening"], namesTo: "shift", valuesTo: "delay" } as const

layer(Frame.local)("Frame.unpivot", it => {
  it.effect("preserves order, retained fields and cell values", () => Effect.gen(function*() {
    const notes = Symbol("notes")
    const shifts = Frame.fromRows([
      { route: "T7", evening: 0, morning: null, [notes]: "holiday" },
      { route: "M2", evening: undefined, morning: false, [notes]: "weekday" },
    ]).pipe(Frame.unpivot(options))
    expect(yield* Frame.collect(shifts)).toStrictEqual([
      { route: "T7", shift: "morning", delay: null, [notes]: "holiday" },
      { route: "T7", shift: "evening", delay: 0, [notes]: "holiday" },
      { route: "M2", shift: "morning", delay: false, [notes]: "weekday" },
      { route: "M2", shift: "evening", delay: undefined, [notes]: "weekday" },
    ])
  }))

  it.effect("unpacks pivot summaries including missing cells", () => Effect.gen(function*() {
    const shifts = Frame.fromRows([{ route: "T7", shift: "morning", delay: 4 }]).pipe(
      Frame.pivot({ index: ["route"], columns: "shift", values: "delay", levels: ["morning", "evening"], fill: null }),
      Frame.unpivot(options),
    )
    expect(yield* Frame.collect(shifts)).toEqual([
      { route: "T7", shift: "morning", delay: 4 },
      { route: "T7", shift: "evening", delay: null },
    ])
  }))

  it.effect("captures the original list when building the query", () => Effect.gen(function*() {
    const columns: ["morning" | "evening", ...Array<"morning" | "evening">] = ["morning", "evening"]
    const shifts = Frame.fromRows([{ morning: 4, evening: 2 }]).pipe(Frame.unpivot({ ...options, columns }))
    columns.reverse()
    expect(yield* Frame.collect(shifts)).toEqual([
      { shift: "morning", delay: 4 },
      { shift: "evening", delay: 2 },
    ])
  }))

  it.effect("reads only the requested rows and cells", () => Effect.gen(function*() {
    const shifts = Frame.fromRows([
      { route: "T7", morning: 4, get evening(): number { throw new Error("unexpected read of the evening cell") } },
      { get route(): string { throw new Error("unexpected read of the next row") }, morning: 2, evening: 3 },
    ]).pipe(Frame.unpivot(options))
    const first = [{ route: "T7", shift: "morning", delay: 4 }]
    expect(yield* Frame.preview(shifts, { rows: 1 })).toEqual(first)
    expect(yield* Frame.collect(shifts.pipe(Frame.limit(1)))).toEqual(first)
  }))

  it.effect("ignores inherited fields and allows reuse of dropped names", () => Effect.gen(function*() {
    const row = Object.setPrototypeOf({ route: "T7", ["__proto__"]: 4 }, {
      get constructor(): never { throw new Error("unexpected read of an inherited value") },
      ignored: true,
    }) as { route: string; __proto__: number; constructor: number | undefined }
    const shifts = Frame.fromRows([row]).pipe(
      Frame.unpivot({ columns: ["__proto__", "constructor"], namesTo: "constructor", valuesTo: "__proto__" }),
    )
    const rows = yield* Frame.collect(shifts)
    expect(rows).toStrictEqual([
      { route: "T7", constructor: "__proto__", ["__proto__"]: 4 },
      { route: "T7", constructor: "constructor", ["__proto__"]: undefined },
    ])
    expect(Object.getPrototypeOf(rows[0]!)).toBe(Object.prototype)
  }))

  it.effect("preserves output names for a left join on an empty closed schema", () => Effect.gen(function*() {
    const schema = Schema.Struct({ route: Schema.String, morning: Schema.Number, evening: Schema.Number })
    const departures = Frame.fromRows([{ route: "T7", id: "a" }])
    for (const rows of [[], [{ route: "M2", morning: 2, evening: 3 }]]) {
      const shifts = Frame.fromRows<typeof schema.Type>(rows, { schema }).pipe(
        Rows.where($ => $.route.eq("T7")),
        Frame.unpivot(options),
      )
      expect(yield* Frame.collect(shifts)).toEqual([])
      expect(yield* Frame.collect(departures.pipe(
        Frame.join(shifts, { on: ["route"], how: "left", cardinality: "many-to-one" }),
      ))).toEqual([{ route: "T7", id: "a", shift: null, delay: null }])
    }
  }))

  it.effect("does not infer a declared shape from fields seen before a filter", () => Effect.gen(function*() {
    const row = { route: "T7", morning: 4 } as { route: string; morning: number; evening: number | undefined }
    const skipped = { ...row, route: "M2", delay: 9 }
    const shifts = Frame.fromRows([row, skipped]).pipe(Rows.where($ => $.route.eq("T7")), Frame.unpivot(options))
    const departures = Frame.fromRows([{ route: "T7" }])
    expect(yield* Frame.collect(departures.pipe(
      Frame.join(shifts, { on: ["route"], how: "inner", cardinality: "one-to-many" }),
    ))).toStrictEqual([
      { route: "T7", shift: "morning", delay: 4 },
      { route: "T7", shift: "evening", delay: undefined },
    ])
  }))

  it.effect("validates names before reading when the shape is known", () => Effect.gen(function*() {
    let reads = 0
    const input = Frame.fromRows([{ route: "T7", get morning() { reads++; return 4 }, evening: 0 }], {
      schema: Schema.Struct({ route: Schema.String, morning: Schema.Number, evening: Schema.Number }),
    })
    for (const invalid of [
      { columns: [] }, { columns: ["morning", "morning"] }, { columns: [""] }, { columns: ["unknown"] },
      { namesTo: "" }, { valuesTo: "" }, { namesTo: "delay" }, { namesTo: "route" }, { valuesTo: "route" },
    ]) {
      // Exercise invalid calls from JavaScript without TypeScript constraints.
      const shifts = input.pipe(Frame.unpivot({ ...options, ...invalid } as typeof options))
      expect(yield* Effect.flip(Frame.check(shifts))).toMatchObject({ _tag: "InvalidPlan" })
      expect(yield* Effect.flip(Frame.collect(shifts))).toMatchObject({ _tag: "InvalidPlan" })
    }
    expect(reads).toBe(0)
  }))

  it.effect("rejects a collision in a row whose shape is unknown until execution", () => Effect.gen(function*() {
    const shifts = Frame.fromRows([{ route: "T7", morning: 4, evening: 0, delay: false }]).pipe(Frame.unpivot(options))
    yield* Frame.check(shifts)
    expect(yield* Effect.flip(Frame.collect(shifts))).toMatchObject({ _tag: "InvalidPlan" })
  }))
})
