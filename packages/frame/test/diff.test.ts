import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Agg, Columns, Frame, Rows } from "@foldy/frame"

layer(Frame.local)("Comparing report versions", it => {
  it.effect("matches reordered rows on composite keys and returns only changes", () => Effect.gen(function*() {
    const trip = (route: string | { line: string; epoch: bigint }, run: string | number, delay: number | null) => ({
      route, run, delay, stamps: { minutes: [1, 3], source: "dispatcher" },
      get notes(): never { throw new Error("diff must not read notes") },
    })
    const first = Frame.fromRows([
      trip({ line: "M2", epoch: 1n }, 3, 7), trip("", 0, null), trip("", "0", 4),
    ])
    const second = Frame.fromRows([
      trip("", 1, 2), trip("", 0, 8), trip({ epoch: 1n, line: "M2" }, 3, 7),
    ])
    const changes = Frame.diff(first, second, { key: ["route", "run"], compare: ["stamps", "delay"] })
    const stamps = { minutes: [1, 3], source: "dispatcher" }
    const rows = yield* Frame.collect(changes.pipe(Rows.orderBy($ => [$.kind.asc()])))
    expect(rows).toEqual([
      { kind: "added", key: { route: "", run: 1 }, before: null, after: { delay: 2, stamps } },
      { kind: "changed", key: { route: "", run: 0 }, before: { delay: null, stamps }, after: { delay: 8, stamps } },
      { kind: "removed", key: { route: "", run: "0" }, before: { delay: 4, stamps }, after: null },
    ])
  }))

  it.effect("checks every key in both versions before producing even an empty output", () => Effect.gen(function*() {
    type Trip = { readonly id?: { line: string; day: bigint } | null | undefined; readonly stop: number }
    const id = { line: "M2", day: 5n }
    const valid = Frame.fromRows<Trip>([{ id: { line: "T7", day: 5n }, stop: 1 }])
    const duplicate = { id: { day: 5n, line: "M2" }, stop: 1 }
    const inherited = Object.assign(Object.create({ id }), { stop: 2 }) as Trip
    for (const invalid of [duplicate, { id: null, stop: 2 }, { id: undefined, stop: 2 }, { stop: 2 }, inherited]) {
      const broken = Frame.fromRows<Trip>([{ id, stop: 1 }, invalid])
      for (const changes of [
        Frame.diff(broken, valid, { key: ["id", "stop"], compare: [] }),
        Frame.diff(valid, broken, { key: ["id", "stop"], compare: [] }),
      ]) {
        yield* Frame.check(changes)
        const rule = invalid === duplicate ? "duplicate-diff-key" : "missing-diff-key"
        for (const read of [Frame.preview(changes, { rows: 0 }), Frame.preview(changes, { rows: 1 }),
        Frame.collect(changes.pipe(Frame.limit(0))), Frame.collect(changes.pipe(Frame.limit(1))),
        Frame.collect(changes, { maxRows: 0 })]) {
          expect(yield* Effect.flip(read)).toMatchObject({ _tag: "DataViolation", rule })
        }
      }
    }
    const onlyInherited = Frame.fromRows<Trip>([inherited])
    expect(yield* Effect.flip(Frame.collect(Frame.diff(onlyInherited, valid, { key: ["id"], compare: [] }))))
      .toMatchObject({ _tag: "DataViolation", rule: "missing-diff-key" })
  }))

  it.effect("detects set changes with empty inputs and an empty comparison list", () => Effect.gen(function*() {
    const empty = Frame.fromRows<{ id: string; delay: number }>([])
    const first = Frame.fromRows([{ id: "a", delay: 4 }, { id: "b", delay: 12 }])
    const second = Frame.fromRows([{ id: "a", delay: 5 }, { id: "c", delay: 15 }])
    const byId = { key: ["id"], compare: [] } as const
    expect(yield* Frame.collect(Frame.diff(empty, empty, byId))).toEqual([])
    const added = Frame.diff(empty, first, { key: ["id"], compare: ["delay"] }).pipe(Rows.orderBy($ => [$.key.id.asc()]))
    expect(yield* Frame.collect(added)).toEqual([
      { kind: "added", key: { id: "a" }, before: null, after: { delay: 4 } },
      { kind: "added", key: { id: "b" }, before: null, after: { delay: 12 } },
    ])
    const removed = Frame.diff(first, empty, byId).pipe(Rows.orderBy($ => [$.key.id.asc()]))
    expect(yield* Frame.collect(removed)).toEqual([
      { kind: "removed", key: { id: "a" }, before: {}, after: null },
      { kind: "removed", key: { id: "b" }, before: {}, after: null },
    ])
    const membership = Frame.diff(first, second, byId).pipe(Rows.orderBy($ => [$.kind.asc()]))
    expect(yield* Frame.collect(membership)).toEqual([
      { kind: "added", key: { id: "c" }, before: null, after: {} },
      { kind: "removed", key: { id: "b" }, before: {}, after: null },
    ])
    expect(yield* Effect.flip(Frame.collect(membership, { maxRows: 1 })))
      .toMatchObject({ _tag: "OutputLimitExceeded", maxRows: 1 })
    expect(yield* Frame.collect(membership.pipe(Frame.limit(1)))).toEqual(yield* Frame.preview(membership, { rows: 1 }))
  }))

  it.effect("preserves own properties including prototype-sensitive names", () => Effect.gen(function*() {
    const trip = (name: string) =>
      Object.defineProperty({ ["__proto__"]: "M2", constructor: name }, "__proto__", { enumerable: false })
    const changes = Frame.diff(Frame.fromRows([trip("before")]), Frame.fromRows([trip("after")]), {
      key: ["__proto__"], compare: ["constructor", "__proto__"],
    })
    const [change] = yield* Frame.collect(changes)
    if (change?.kind !== "changed") throw new Error("expected a change")
    for (const projection of [change.key, change.before, change.after]) {
      expect(Object.getPrototypeOf(projection)).toBe(Object.prototype)
      expect(Object.hasOwn(projection, "__proto__")).toBe(true)
      expect(projection["__proto__"]).toBe("M2")
    }
    expect(Object.hasOwn(change.before, "constructor")).toBe(true)
    expect(Object.hasOwn(change.after, "constructor")).toBe(true)
    expect([change.before.constructor, change.after.constructor]).toEqual(["before", "after"])

    type OptionalTrip = { readonly id: number; readonly delay?: number | undefined }
    const first = Frame.fromRows<OptionalTrip>([{ id: 0, delay: undefined }])
    const inherited = Object.create({ get delay(): never { throw new Error("diff must not read inherited properties") } })
    const second = Frame.fromRows<OptionalTrip>([Object.assign(inherited, { id: 0 })])
    expect(yield* Frame.collect(Frame.diff(first, second, { key: ["id"], compare: ["delay"] }))).toStrictEqual([
      { kind: "changed", key: { id: 0 }, before: { delay: undefined }, after: {} },
    ])
  }))

  it.effect("validates field lists and declared columns before reading rows", () => Effect.gen(function*() {
    const declared = Frame.fromRows([], { schema: Schema.Struct({ id: Schema.String, delay: Schema.Number }) })
    const projected = declared.pipe(Columns.select($ => ({ id: $.id }))) as unknown as typeof declared
    const known = { key: ["id"], compare: ["delay"] } as const
    for (const options of [
      { key: [], compare: [] }, { key: [""], compare: [] }, { key: ["id", "id"], compare: [] },
      { key: ["id"], compare: ["delay", "delay"] }, { key: ["id"], compare: [1] },
      { key: "id", compare: [] }, { key: ["id"], compare: null },
    ]) {
      const changes = Frame.diff(declared, declared, options as unknown as typeof known)
      expect(yield* Effect.flip(Frame.check(changes))).toMatchObject({ _tag: "InvalidPlan" })
      expect(yield* Effect.flip(Frame.preview(changes, { rows: 0 }))).toMatchObject({ _tag: "InvalidPlan" })
    }
    for (const changes of [Frame.diff(projected, declared, known), Frame.diff(declared, projected, known),
    Frame.diff(projected, declared, { key: ["delay"], compare: [] })]) {
      expect(yield* Effect.flip(Frame.check(changes))).toMatchObject({ _tag: "InvalidPlan", message: expect.stringContaining("delay") })
    }
  }))

  it.effect("compares summaries and exposes nested fields to the next step", () => Effect.gen(function*() {
    const first = Frame.fromRows([{ route: "M2" }, { route: "T7" }])
    const second = Frame.fromRows([{ route: "M2" }, { route: "M2" }, { route: "T7" }])
    const report = (trips: typeof first) => trips.pipe(Frame.groupBy($ => ({ route: $.route })),
      Frame.summarize(() => ({ calls: Agg.count() })))
    const changes = Frame.diff(report(first), report(second), { key: ["route"], compare: ["calls"] })
    const bulletin = changes.pipe(Rows.where($ => $.kind.eq("changed")),
      Columns.select($ => ({ route: $.key.route, increase: $.after.calls.sub($.before.calls) })))
    yield* Frame.check(bulletin)
    expect(yield* Frame.collect(bulletin)).toEqual([{ route: "M2", increase: 1 }])
  }))
})
