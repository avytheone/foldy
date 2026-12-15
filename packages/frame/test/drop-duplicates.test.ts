import { expect, layer } from "@effect/vitest"
import { Columns, Frame, Rows } from "@foldy/frame"
import { decodedStream } from "@foldy/frame/adapter"
import { Effect, Schema, Stream } from "effect"

const arrival = Schema.Struct({ id: Schema.Number, route: Schema.NullOr(Schema.String), slot: Schema.Number })
const rows = [
  { id: 5, route: "T7", slot: 1 }, { id: 4, route: "M2", slot: 1 },
  { id: 0, route: "T7", slot: 1 }, { id: 2, route: "T7", slot: 2 },
  { id: 1, route: null, slot: 1 }, { id: 3, route: null, slot: 1 },
  { id: 6, route: "M2", slot: 1 }, { id: 7, route: "A1", slot: 1 },
]

layer(Frame.local)("Dropping duplicates", it => {
  it.effect("picks representatives in input order for composite keys and copies options", () => Effect.gen(function*() {
    const options: { by: ["route" | "slot", "route" | "slot"]; keep?: "first" | "last" } = { by: ["route", "slot"] }
    const first = Rows.dropDuplicates(options)
    options.by[0] = "slot"
    options.keep = "last"
    for (const source of [Frame.fromRows(rows), Frame.fromStream(Stream.fromIterable(rows), { schema: arrival })]) {
      const ordered = source.pipe(Rows.orderBy($ => [$.id.asc()]))
      for (const [plan, ids] of [
        [first(ordered), [0, 1, 2, 4, 7]],
        [Rows.dropDuplicates({ by: ["route", "slot"], keep: "last" })(ordered), [2, 3, 5, 6, 7]],
        [Rows.dropDuplicates({ by: ["route", "slot"], keep: "none" })(ordered), [2, 7]],
      ] as const) {
        expect(yield* Frame.collect(plan)).toEqual(ids.map(id => rows.find(row => row.id === id)))
      }
    }
  }))

  it.effect("normalizes only key fields and compares structured values without reading the payload", () => Effect.gen(function*() {
    type Key = { readonly stop: string; readonly line: number } | bigint | number | string | null | undefined
    type Entry = { readonly id: string; readonly key?: Key; readonly payload?: unknown }
    const absent = Object.setPrototypeOf({
      id: "absent",
      get payload(): never { throw new Error("unexpected non-key field") },
    }, { get key(): never { throw new Error("inherited field") } }) as Entry
    const ownNull = { id: "null", key: null }
    const source = Frame.fromRows<Entry>([
      absent, { id: "undefined", key: undefined }, ownNull,
      { id: "object", key: { stop: "M2", line: 1 } }, { id: "same object", key: { line: 1, stop: "M2" } },
      { id: "number", key: -0 }, { id: "zero duplicate", key: 0 }, { id: "bigint", key: 0n }, { id: "string", key: "0" },
      { id: "nan", key: NaN }, { id: "nan duplicate", key: NaN },
    ])
    const first = yield* Frame.collect(source.pipe(Rows.dropDuplicates({ by: ["key"] })))
    expect(first.map(row => row.id)).toEqual(["absent", "object", "number", "bigint", "string", "nan"])
    expect(first[0]).toBe(absent)
    expect(Object.hasOwn(first[0]!, "key")).toBe(false)
    expect(Object.is(first[2]!.key, -0)).toBe(true)
    const last = yield* Frame.collect(source.pipe(Rows.dropDuplicates({ by: ["key"], keep: "last" })))
    expect(last.map(row => row.id)).toEqual(["null", "same object", "zero duplicate", "bigint", "string", "nan duplicate"])
    expect(last[0]).toBe(ownNull)
    const singletons = yield* Frame.collect(source.pipe(Rows.dropDuplicates({ by: ["key"], keep: "none" })))
    expect(singletons.map(row => row.id)).toEqual(["bigint", "string"])
  }))

  it.effect("compares rational keys without rounding and preserves them after filtering", () => Effect.gen(function*() {
    const step = 2 ** -54
    const source = Frame.fromRows([
      { id: "above", delta: step }, { id: "equal", delta: 0 }, { id: "higher", delta: step * 2 }, { id: "same above", delta: step },
    ]).pipe(
      Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
      Columns.derive($ => ({ key: $.delta.add(1) })),
    )
    const unique = source.pipe(
      Rows.dropDuplicates({ by: ["key"], keep: "last" }),
      Columns.select($ => ({ id: $.id, delta: $.key.sub(1) })),
    )
    expect(yield* Frame.collect(unique)).toEqual([
      { id: "equal", delta: 0 }, { id: "higher", delta: step * 2 }, { id: "same above", delta: step },
    ])
  }))

  it.effect("checks a closed schema before reading and preserves fields on an empty result", () => Effect.gen(function*() {
    const unread = Frame.fromStream(Stream.fromEffect(Effect.die("unexpected source read")), { schema: arrival })
    type Options = { readonly by: readonly ["route"]; readonly keep?: "first" }
    for (const input of [null, {}, { by: [] }, { by: [""] }, { by: [0] }, { by: ["route", "route"] }, { by: ["wrong"] },
      { by: ["route"], keep: "any" }, { by: ["route"], keep: null }]) {
      const plan = unread.pipe(Rows.dropDuplicates(input as unknown as Options))
      expect(yield* Effect.flip(Frame.check(plan))).toMatchObject({ _tag: "InvalidPlan" })
      expect(yield* Effect.flip(Frame.collect(plan))).toMatchObject({ _tag: "InvalidPlan" })
    }
    const noSurvivors = Frame.fromRows([rows[0]!, rows[0]!], { schema: arrival }).pipe(
      Rows.dropDuplicates({ by: ["route"], keep: "none" }),
    )
    const empty = Frame.fromRows([], { schema: arrival }).pipe(Rows.dropDuplicates({ by: ["route"] }))
    for (const plan of [empty, noSurvivors]) {
      const view = Frame.explain(plan)
      expect(view.nodes.at(-1)).toMatchObject({ kind: "dropDuplicates", fields: ["id", "route", "slot"] })
      expect(view.requires).toContain("frame.dropDuplicates")
      const left = Frame.fromRows([{ id: 9 }])
      const joined = left.pipe(Frame.join(plan, { on: ["id"], how: "left", cardinality: "many-to-one" }))
      expect(yield* Frame.collect(joined)).toEqual([{ id: 9, route: null, slot: null }])
    }
  }))

  it.effect("emits a prefix without reading the tail and rebuilds groups on each run", () => Effect.gen(function*() {
    const disconnected = { _tag: "Disconnected" } as const
    let opened = 0
    let closed = 0
    const source = decodedStream(Stream.unwrap(Effect.acquireRelease(
      Effect.sync(() => {
        opened++
        return Stream.make(rows[0]!, rows[2]!, rows[3]!, {
          id: -1, get route(): never { throw new Error("unrequested tail") }, slot: 9,
        })
      }),
      () => Effect.sync(() => { closed++ }),
    )), arrival.ast)
    const first = source.pipe(Rows.dropDuplicates({ by: ["route", "slot"] }))
    expect(yield* Frame.preview(first, { rows: 0 })).toEqual([])
    expect(opened).toBe(0)
    expect(yield* Frame.preview(first, { rows: 2 })).toEqual([rows[0], rows[3]])
    expect(yield* Frame.collect(first.pipe(Frame.limit(2)))).toEqual([rows[0], rows[3]])
    expect({ opened, closed }).toEqual({ opened: 2, closed: 2 })
    const interrupted = Frame.fromStream(Stream.make(rows[0], rows[3]).pipe(Stream.concat(Stream.fail(disconnected))), { schema: arrival })
    for (const keep of ["last", "none"] as const) {
      const plan = interrupted.pipe(Rows.dropDuplicates({ by: ["slot"], keep }))
      expect(yield* Effect.flip(Frame.preview(plan, { rows: 1 }))).toBe(disconnected)
    }
  }))
})
