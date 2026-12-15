import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Columns, Frame, Series } from "@foldy/frame"

const policy = { mode: "exact-rational", inputs: "binary64-exact" } as const
const step = 2 ** -54

layer(Frame.local)("Plan-wide exact arithmetic", it => {
  it.effect("applies exact mode to both branches without changing the original plan", () => Effect.gen(function*() {
    const events = Frame.fromRows([{ n: 2 ** 53 }])
    const ordinary = events.pipe(Columns.select($ => ({ delta: $.n.add(1).sub($.n) })))
    const exact = Frame.withArithmetic(policy)
    const both = Frame.concat(ordinary, ordinary.pipe(exact)).pipe(Frame.distinct())
    expect(yield* Frame.collect(both)).toEqual([{ delta: 1 }])
    expect(yield* Frame.collect(ordinary)).toEqual([{ delta: 0 }])
    expect(yield* Frame.collect(Frame.concat(ordinary, ordinary).pipe(exact))).toEqual([{ delta: 1 }, { delta: 1 }])
  }))

  it.effect("preserves snapshot fractions for further calculations and exports plain numbers", () => Effect.gen(function*() {
    const source = Frame.fromRows([{ n: 1 }]).pipe(
      Frame.withArithmetic(policy), Columns.select($ => ({ x: $.n.add(step) })),
    )
    const snapshot = yield* Frame.materialize(source)
    expect(yield* Frame.preview(snapshot, { rows: 1 })).toEqual([{ x: 1 }])
    const report = snapshot.pipe(Columns.select($ => ({ above: $.x.gt(1), delta: $.x.sub(1) })))
    expect(yield* Frame.collect(report)).toEqual([{ above: true, delta: step }])
    expect(yield* Series.quantile(Frame.series(snapshot, $ => $.x.sub(1)), 0.5, { method: "linear", empty: "null" })).toBe(step)
  }))

  it.effect("joins equal fractions and separates values that only match after rounding", () => Effect.gen(function*() {
    const left = Frame.fromRows([{ id: "third", n: 1, d: 3 }, { id: "one", n: 3, d: 3 }]).pipe(
      Columns.select($ => ({ id: $.id, k: $.n.div($.d) })),
    )
    const right = Frame.fromRows([{ label: "two sixths", n: 2, d: 6 }, { label: "one", n: 1, d: 1 }]).pipe(
      Columns.select($ => ({ label: $.label, k: $.n.div($.d) })),
    )
    const rounded = Frame.fromRows([{ label: "rounded", k: 1 / 3 }])
    const joined = left.pipe(Frame.join(Frame.concat(right, rounded), { on: ["k"], how: "inner", cardinality: "one-to-one" }), Frame.withArithmetic(policy))
    expect(yield* Frame.collect(joined)).toEqual([{ id: "third", k: 1 / 3, label: "two sixths" }, { id: "one", k: 1, label: "one" }])
  }))

  it.effect("compares without rounding in diff and rounds nested cells only at output", () => Effect.gen(function*() {
    const before = Frame.fromRows([{ id: "A", x: 1 }])
    const after = before.pipe(Columns.derive($ => ({ x: $.x.add(step) })))
    const changed = Frame.diff(before, after, { key: ["id"], compare: ["x"] }).pipe(Frame.withArithmetic(policy))
    const snapshot = yield* Frame.materialize(changed)
    expect(yield* Frame.collect(snapshot)).toStrictEqual([{ kind: "changed", key: { id: "A" }, before: { x: 1 }, after: { x: 1 } }])
    const report = snapshot.pipe(Columns.select($ => ({ fresh: $.after, delta: $.after.x.sub($.before.x) })))
    expect(yield* Frame.collect(report)).toStrictEqual([{ fresh: { x: 1 }, delta: step }])
  }))

  it.effect("leaves user-provided nested data untouched on export", () => Effect.gen(function*() {
    const opaque = (): never => { throw new Error("nested data must stay opaque") }
    const payload = new Proxy({}, { ownKeys: opaque, getPrototypeOf: opaque })
    let reads = 0
    const plain = { get unused() { reads++; return 1 }, payload }
    const raw = yield* Frame.collect(Frame.fromRows([plain]).pipe(Frame.withArithmetic(policy)))
    expect(raw[0]).toBe(plain)
    const query = Frame.fromRows([{ n: 1, payload }]).pipe(Columns.select($ => ({ x: $.n.div(3), payload: $.payload })), Frame.withArithmetic(policy))
    const [result] = yield* Frame.collect(query)
    expect(result?.x).toBe(1 / 3)
    expect(result?.payload).toBe(payload)
    expect(reads).toBe(0)
  }))

  it.effect("captures options at construction and rejects invalid modes before reading", () => Effect.gen(function*() {
    let reads = 0
    const rows = Frame.fromRows([{ get n() { reads++; return 1 } }], { schema: Schema.Struct({ n: Schema.Number }) })
    const mutable = { ...policy } as { mode: string; inputs: string }
    const good = Frame.withArithmetic(mutable as typeof policy)(rows)
    mutable.mode = "approximate"
    for (const options of [mutable, { ...policy, inputs: "decimal" }]) {
      const invalid = rows.pipe(Frame.withArithmetic(options as typeof policy), Frame.withArithmetic(policy))
      expect((yield* Effect.flip(Frame.check(invalid)))._tag).toBe("InvalidPlan")
      expect((yield* Effect.flip(Frame.collect(invalid)))._tag).toBe("InvalidPlan")
    }
    yield* Frame.check(good)
    expect(reads).toBe(0)
    expect(yield* Frame.collect(good)).toEqual([{ n: 1 }])
  }))
})
