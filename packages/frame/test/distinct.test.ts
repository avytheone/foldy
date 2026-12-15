import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

layer(Frame.local)("Distinct rows", it => {
  it.effect("compares own enumerable fields regardless of prototype and key order", () => Effect.gen(function*() {
    const mark = Symbol("mark")
    const tag = Symbol("tag")
    const otherMark = Symbol("mark")
    class Arrival {
      readonly route = "T7"
      readonly stop = { id: 9n, zone: "A" }
      readonly [mark] = true
      readonly [tag] = 1
      get inherited(): never { throw new Error("unexpected column") }
    }
    const first = Object.defineProperty(new Arrival(), "hidden", {
      get() { throw new Error("non-enumerable property") },
    })
    const same = { [tag]: 1, [mark]: true, stop: { zone: "A", id: 9n }, route: "T7" }
    const changed = { ...same, [mark]: false }
    const other = { route: "T7", stop: same.stop, [otherMark]: true, [tag]: 1 }
    const rows = yield* Frame.collect(Frame.fromRows([first, same, changed, other]).pipe(Frame.distinct()))
    expect(rows).toEqual([first, changed, other])
    expect(rows[0]).toBe(first)
  }))

  it.effect("projects own fields and distinguishes missing, undefined, null and zero", () => Effect.gen(function*() {
    const side = { ["__proto__"]: { route: "T7", stops: [9n] }, constructor: 7, note: "hidden" }
    const inherited = Object.setPrototypeOf({ ...side }, {
      get n(): never { throw new Error("inherited field") },
    }) as typeof side & { n?: number | null | undefined }
    const rows = yield* Frame.collect(Frame.fromRows([
      inherited,
      { ...side, n: undefined },
      { ...side, n: null },
      { ...side, n: 0 },
      { ["__proto__"]: { stops: [9n], route: "T7" }, constructor: 7, note: "another row", n: 0 },
    ]).pipe(Frame.distinct("__proto__", "constructor", "n")))
    const key = { ["__proto__"]: side.__proto__, constructor: 7 }
    expect(rows).toStrictEqual([key, { ...key, n: undefined }, { ...key, n: null }, { ...key, n: 0 }])
    expect(Object.getPrototypeOf(rows[0]!)).toBe(Object.prototype)
  }))

  it.effect("preview and limit read only requested rows and skip excluded columns", () => Effect.gen(function*() {
    let reads = 0
    const rows = [1, 1, 2, 3].map(n => ({
      get n() { reads++; return n },
      get unused(): never { throw new Error("excluded column") },
    }))
    const plan = Frame.fromRows(rows).pipe(Frame.distinct("n"))
    expect(yield* Frame.preview(plan, { rows: 0 })).toEqual([])
    expect(reads).toBe(0)
    expect(yield* Frame.preview(plan, { rows: 2 })).toEqual([{ n: 1 }, { n: 2 }])
    expect(reads).toBe(3)
    expect(yield* Frame.collect(plan.pipe(Frame.limit(1)))).toEqual([{ n: 1 }])
    expect(reads).toBe(4)
  }))

  it.effect("retains projected names for a left join with an empty right table", () => Effect.gen(function*() {
    const empty = Frame.fromRows<{
      readonly route: string; readonly stop: string; readonly comment: string
    }>([]).pipe(Frame.distinct("route", "stop"), Frame.distinct())
    const report = Frame.fromRows([{ route: "T7" }]).pipe(
      Frame.join(empty, { on: ["route"], how: "left", cardinality: "many-to-one" }),
    )
    expect(yield* Frame.collect(report)).toStrictEqual([{ route: "T7", stop: null }])
  }))

  it.effect("rejects duplicate, empty and unknown names before touching the source", () => Effect.gen(function*() {
    const source = Frame.fromRows([{ get route(): string { throw new Error("unexpected source read") } }], {
      schema: Schema.Struct({ route: Schema.String }),
    })
    for (const fields of [["route", "route"], [""], ["stop"], [0]]) {
      // JavaScript can pass arguments excluded by the type signature.
      const plan = source.pipe(Frame.distinct(...fields as unknown as ["route"]))
      expect((yield* Effect.flip(Frame.check(plan)))._tag).toBe("InvalidPlan")
      expect((yield* Effect.flip(Frame.preview(plan, { rows: 0 })))._tag).toBe("InvalidPlan")
    }
  }))
})
