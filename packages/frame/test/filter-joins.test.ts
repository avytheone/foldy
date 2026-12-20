import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Context, Deferred, Effect, Exit, Fiber, Schema, Sink, Stream } from "effect"

type Sale = { id: number; k: number | null }
type Entry = { id: string; k: number | null }
const sales: readonly Sale[] = [
  { id: 11, k: 1 }, { id: 12, k: 1 }, { id: 13, k: 2 }, { id: 14, k: null },
]
const entries: readonly Entry[] = [{ id: "a", k: 1 }, { id: "b", k: 1 }, { id: "c", k: null }]
const left = Frame.fromRows(sales), right = Frame.fromRows(entries)
const modes = ["semi", "anti"] as const
const on = ["k"] as const
type How = (typeof modes)[number]
const options = (how: How, cardinality: Frame.JoinCardinality = "many-to-many") => ({ on, how, cardinality })

class Sales extends Context.Service<Sales, readonly Sale[]>()("filter/sales") {}
class Entries extends Context.Service<Entries, readonly Entry[]>()("filter/entries") {}

layer(Frame.local)("Left-row filtering joins", it => {
  it.effect("selects left occurrences once, in order, even when payload names collide", () => Effect.gen(function*() {
    const semi = yield* Frame.collect(left.pipe(Frame.join(right, options("semi"))))
    const anti = yield* Frame.collect(Frame.join(left, right, options("anti")))
    expect(semi.map(row => row.k)).toEqual([1, 1])
    expect(anti.map(row => row.k)).toEqual([2, null])
    expect(semi).toEqual(sales.slice(0, 2))
    expect(anti).toEqual(sales.slice(2))
    const shuffled = Frame.fromRows([sales[2]!, sales[1]!, sales[3]!, sales[0]!, sales[1]!])
    const selected = shuffled.pipe(Frame.join(right, options("semi")))
    expect((yield* Frame.collect(selected)).map(r => r.id)).toEqual([12, 11, 12])
    expect(yield* Frame.preview(selected, { rows: 1 })).toEqual([sales[1]])
    expect(yield* Effect.flip(Frame.collect(selected, { maxRows: 2 }))).toBeInstanceOf(Frame.OutputLimitExceeded)
  }))

  it.effect("handles empty inputs, including a lookup with no known columns", () => Effect.gen(function*() {
    const empty = Frame.fromRows<Entry>([])
    for (const how of modes) {
      expect(yield* Frame.collect(Frame.join(left, empty, options(how)))).toEqual(how === "anti" ? sales : [])
      expect(yield* Frame.collect(Frame.join(Frame.fromRows<Sale>([]), right, options(how)))).toEqual([])
      expect(yield* Frame.collect(Frame.join(Frame.fromRows<Sale>([]), empty, options(how)))).toEqual([])
    }
  }))

  it.effect("matches complete composite keys with ordinary Frame equality", () => Effect.gen(function*() {
    type Row = { k?: number | string | null | undefined; g?: boolean | null }
    const rows: Row[] = [
      { k: 0, g: false }, { k: "0", g: false }, { k: 0, g: true }, { k: 0, g: null }, { g: false },
      { k: null, g: false }, { k: undefined, g: false }, { k: 0 }, { k: "", g: false },
    ]
    const a = Frame.fromRows(rows)
    const b = Frame.fromRows([rows[0]!, ...rows.slice(3), ...rows.slice(3, 8)])
    for (const how of modes) {
      const plan = Frame.join(a, b, { how, on: ["k", "g"], cardinality: "one-to-one" })
      expect(yield* Frame.collect(plan)).toEqual(how === "semi" ? [rows[0], rows[8]] : rows.slice(1, 8))
    }
  }))

  it.effect("checks both cardinalities before emission, including unmatched duplicate keys", () => Effect.gen(function*() {
    const a = Frame.fromRows([{ k: 1 }, { k: 2 }, { k: 2 }])
    const b = Frame.fromRows([{ k: 1 }, { k: 3 }, { k: 3 }])
    for (const how of modes) {
      for (const [cardinality, side] of [
        ["one-to-one", "right"], ["one-to-many", "left"], ["many-to-one", "right"],
      ] as const) {
        const plan = Frame.join(a, b, options(how, cardinality))
        yield* Frame.check(plan)
        const failure = { _tag: "DataViolation", rule: "duplicate-join-key", message: expect.stringContaining(side) }
        expect(yield* Effect.flip(Frame.preview(plan, { rows: 0 }))).toMatchObject(failure)
        expect(yield* Effect.flip(Frame.collect(plan.pipe(Frame.limit(0))))).toMatchObject(failure)
        let writes = 0
        const write = Frame.run(plan, Sink.forEach(() => Effect.sync(() => { writes++ })))
        expect(yield* Effect.flip(write)).toMatchObject(failure)
        expect(writes).toBe(0)
      }
      const uniqueLeft = a.pipe(Frame.limit(1))
      const uniqueRight = b.pipe(Frame.limit(1))
      expect(yield* Frame.collect(Frame.join(a, uniqueRight, options(how, "many-to-one"))))
        .toEqual(how === "semi" ? [{ k: 1 }] : [{ k: 2 }, { k: 2 }])
      expect(yield* Frame.collect(Frame.join(uniqueLeft, b, options(how, "one-to-many"))))
        .toEqual(how === "semi" ? [{ k: 1 }] : [])
      expect(yield* Frame.collect(Frame.join(uniqueLeft, uniqueRight, options(how, "one-to-one"))))
        .toEqual(how === "semi" ? [{ k: 1 }] : [])
    }
  }))

  it.effect("captures options, describes only left fields and validates both branches without reads", () => Effect.gen(function*() {
    let calls = 0
    const a = Frame.fromEffect(Effect.sync(() => { calls++; return sales })).pipe(Frame.select($ => ({ id: $.id, k: $.k })))
    const b = Frame.fromEffect(Effect.sync(() => { calls++; return entries })).pipe(
      Frame.select($ => ({ id: $.id, k: $.k, hidden: $.id })),
    )
    const query: { on: ["k"]; how: How; cardinality: Frame.JoinCardinality } =
      { on: ["k"], how: "semi", cardinality: "many-to-many" }
    const keep = Frame.join(b, query)
    query.on[0] = "unknown" as never
    query.how = "anti"
    query.cardinality = "one-to-one"
    const plan = a.pipe(keep)
    const view = Frame.explain(plan)
    expect(view.nodes.at(-1)).toMatchObject({ kind: "join", fields: ["id", "k"] })
    expect(view.requires).toContain("frame.join.semi")
    expect(Frame.explain(Frame.join(a, b, options("anti"))).requires).toContain("frame.join.anti")
    yield* Frame.check(plan)
    for (const how of modes) {
      const broken = Frame.join(a, b.pipe(Frame.limit(-1)), options(how))
      expect(yield* Effect.flip(Frame.collect(broken))).toBeInstanceOf(Frame.InvalidPlan)
      for (const keys of [[], [""], ["k", "k"], ["absent"], ["hidden"]]) {
        const invalid = Frame.join(a, b, { ...options(how), on: keys as ["k"] })
        expect(yield* Effect.flip(Frame.check(invalid))).toBeInstanceOf(Frame.InvalidPlan)
      }
    }
    expect(calls).toBe(0)
    expect(yield* Frame.collect(plan)).toEqual(sales.slice(0, 2))
    expect(calls).toBe(2)
  }))

  it.effect("keeps the left schema through snapshots and later joins, including empty results", () => Effect.gen(function*() {
    const shaped = left.pipe(Frame.select($ => ({ k: $.k, sale: $.id })))
    const matched = Frame.join(shaped, right, options("semi"))
    const unmatched = Frame.join(matched, right, options("anti"))
    const next = Frame.fromRows([{ k: 99, id: "outer" }])
    const result = yield* Frame.withMaterialized(unmatched, empty =>
      Frame.collect(Frame.join(next, empty, { how: "left", on, cardinality: "many-to-one" })))
    expect(result).toEqual([{ k: 99, id: "outer", sale: null }])
  }))

  it.effect("reads streams once, ignores right payloads and can stop the unconstrained left early", () => Effect.gen(function*() {
    for (const how of modes) {
      const opens = [0, 0], closes = [0, 0]
      let pulls = 0
      function counted<A>(values: readonly A[], index: 0 | 1) {
        return Stream.unwrap(Effect.acquireRelease(Effect.sync(() => {
          opens[index]!++
          return Stream.fromIterable(values, { chunkSize: 1 })
        }), () => Effect.sync(() => { closes[index]!++ })))
      }
      const l = Frame.fromStream(counted(sales, 0).pipe(Stream.tap(() => Effect.sync(() => { pulls++ }))))
      const r = Frame.fromStream(counted(entries.map(e => ({
        k: e.k, get id(): string { throw new Error("right payload must remain unread") },
      })), 1))
      const query = Frame.join(l, r, options(how))
      yield* Frame.check(query)
      expect(opens).toEqual([0, 0])
      expect(yield* Frame.preview(query, { rows: 1 })).toEqual([sales[how === "semi" ? 0 : 2]])
      expect(opens).toEqual([1, 1])
      expect(closes).toEqual([1, 1])
      expect(pulls).toBe(how === "semi" ? 1 : 3)
    }
  }))

  it.effect("preserves source services and failures from both inputs", () => Effect.gen(function*() {
    for (const how of modes) {
      const plan = Frame.join(Frame.fromEffect(Sales), Frame.fromEffect(Entries), options(how))
      const result = yield* Frame.collect(plan).pipe(Effect.provideService(Sales, sales), Effect.provideService(Entries, entries))
      expect(result).toEqual(how === "semi" ? sales.slice(0, 2) : sales.slice(2))
      const a = { _tag: "LeftDown" } as const, b = { _tag: "RightDown" } as const
      const brokenLeft = Frame.fromStream(Stream.fromIterable(sales).pipe(Stream.concat(Stream.fail(a))))
      const brokenRight = Frame.fromStream(Stream.fromIterable(entries).pipe(Stream.concat(Stream.fail(b))))
      expect(yield* Effect.flip(Frame.collect(Frame.join(brokenLeft, right, options(how))))).toBe(a)
      expect(yield* Effect.flip(Frame.collect(Frame.join(left, brokenRight, options(how))))).toBe(b)
      const corrupt = Frame.fromRows([{ k: 1, n: NaN }], { schema: Schema.Struct({ k: Schema.Number, n: Schema.Finite }) })
      expect(yield* Effect.flip(Frame.collect(Frame.join(left, corrupt, options(how))))).toBeInstanceOf(Schema.SchemaError)
    }
  }))

  it.effect("closes a cancelled stream on either side", () => Effect.gen(function*() {
    for (const side of ["left", "right"]) {
      let closed = false
      const started = yield* Deferred.make<void>()
      const pending = Frame.fromStream(Stream.unwrap(Effect.acquireRelease(
        Effect.succeed(Stream.fromArray(sales).pipe(Stream.concat(
          Stream.fromEffectDrain(Deferred.succeed(started, undefined).pipe(Effect.andThen(Effect.never))),
        ))),
        () => Effect.sync(() => { closed = true }),
      )))
      const plan = side === "left" ? Frame.join(pending, right, options("semi")) : Frame.join(left, pending, options("anti"))
      const job = Frame.collect(plan).pipe(Effect.ensuring(Deferred.succeed(started, undefined)))
      const fiber = yield* Effect.forkScoped(job)
      yield* Deferred.await(started)
      yield* Fiber.interrupt(fiber)
      expect(Exit.hasInterrupts(yield* Fiber.await(fiber))).toBe(true)
      expect(closed).toBe(true)
    }
  }))
})
