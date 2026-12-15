import { expect, layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Agg, Columns, Frame, Rows } from "@foldy/frame"

layer(Frame.local)("Concatenating batches", it => {
  it.effect("appends inputs in order, including empty inputs and repeated queries", () => Effect.gen(function*() {
    const morning = Frame.fromRows([{ route: "T7", delay: null }, { route: "M2", delay: 0 }])
    const empty = Frame.fromRows<{ route: string; delay: number }>([])
    const evening = Frame.fromRows([{ code: "M2", minutes: 4 }]).pipe(
      Columns.select($ => ({ delay: $.minutes, route: $.code })),
    )
    const day = Frame.concat(empty, morning, Frame.concat(empty, evening), morning)
    expect(yield* Frame.collect(day)).toEqual([
      { route: "T7", delay: null }, { route: "M2", delay: 0 }, { route: "M2", delay: 4 },
      { route: "T7", delay: null }, { route: "M2", delay: 0 },
    ])
    const counts = day.pipe(Frame.groupBy($ => ({ route: $.route })), Frame.summarize(() => ({ n: Agg.count() })),
      Rows.orderBy($ => [$.route.asc()]))
    expect(yield* Frame.collect(counts)).toEqual([{ route: "M2", n: 3 }, { route: "T7", n: 2 }])
    expect(yield* Frame.collect(Frame.concat(evening))).toEqual([{ route: "M2", delay: 4 }])
    expect(yield* Frame.collect(Frame.concat(empty, empty))).toEqual([])
  }))

  it.effect("shares one output limit across inputs and skips unused tail calculations", () => Effect.gen(function*() {
    const part = (ids: ReadonlyArray<number>) => Frame.fromRows(ids.map(id => ({ id })))
    const tail = Frame.fromRows([{ get id(): number { throw new Error("unexpected read") } }]).pipe(Columns.select($ => ({ id: $.id })))
    const head = Frame.concat(part([3, 1]), part([]), part([2, 2]))
    const all = Frame.concat(head, tail)
    const prefix = [{ id: 3 }, { id: 1 }, { id: 2 }]
    expect(yield* Frame.preview(all, { rows: 3 })).toEqual(prefix)
    expect(yield* Frame.collect(all.pipe(Frame.limit(3)), { maxRows: 3 })).toEqual(prefix)
    expect(yield* Effect.flip(Frame.collect(all, { maxRows: 3 }))).toMatchObject({ _tag: "OutputLimitExceeded", maxRows: 3 })
  }))

  it.effect("preserves declared names in an empty concatenated lookup for a left join", () => Effect.gen(function*() {
    const shape = Schema.Struct({ route: Schema.String, label: Schema.String })
    const open = Frame.fromRows<typeof shape.Type>([])
    const declared = Frame.fromRows([], { schema: shape })
    const filtered = Frame.fromRows([{ route: "M2", label: "Circle Line" }]).pipe(Frame.limit(0))
    const journal = Frame.fromRows([{ id: 1, route: "T7" }])
    for (const directory of [Frame.concat(open, declared), Frame.concat(filtered, open)]) {
      const plan = journal.pipe(Frame.join(directory, { on: ["route"], how: "left", cardinality: "many-to-one" }))
      yield* Frame.check(plan)
      expect(yield* Frame.collect(plan)).toEqual([{ id: 1, route: "T7", label: null }])
    }
  }))

  it.effect("checks all plans before reading and decodes sources even for a short result", () => Effect.gen(function*() {
    const events = Frame.fromRows([{ n: 1 }])
    const badRow = Frame.fromRows([{ n: NaN }], { schema: Schema.Struct({ n: Schema.Finite }) })
    const badPlan = Frame.concat(badRow, events, events.pipe(Frame.limit(-1)))
    expect((yield* Effect.flip(Frame.check(badPlan)))._tag).toBe("InvalidPlan")
    expect((yield* Effect.flip(Frame.collect(badPlan)))._tag).toBe("InvalidPlan")
    const unread = Frame.concat(events, badRow)
    yield* Frame.check(unread)
    expect(yield* Effect.flip(Frame.preview(unread, { rows: 1 }))).toBeInstanceOf(Schema.SchemaError)
    expect(yield* Effect.flip(Frame.collect(unread.pipe(Frame.limit(0))))).toBeInstanceOf(Schema.SchemaError)
  }))

  it.effect("requires explicit renaming with Columns.select to align different field names", () => Effect.gen(function*() {
    const events = Frame.fromRows([{ route: "M2" }])
    const other = Frame.fromRows([{ code: "T7" }])
    const known = Frame.concat(events.pipe(Columns.select($ => ({ route: $.route }))), Frame.fromRows([]),
      other.pipe(Columns.select($ => ({ code: $.code }))))
    expect(yield* Effect.flip(Frame.check(known))).toMatchObject({ _tag: "InvalidPlan", message: expect.stringMatching(/concat.*select/i) })
    const open = Frame.concat(events, other)
    yield* Frame.check(open)
    expect(yield* Effect.flip(Frame.preview(open, { rows: 1 }))).toMatchObject({ _tag: "InvalidPlan" })
    expect(yield* Frame.collect(Frame.concat(events, other.pipe(Columns.select($ => ({ route: $.code }))))))
      .toEqual([{ route: "M2" }, { route: "T7" }])
  }))

  it.effect("distinguishes no inputs from a table with no records", () => Effect.gen(function*() {
    // @ts-expect-error Exercise the JavaScript call form as well.
    const none = Frame.concat<readonly [Frame<object>]>()
    for (const plan of [none, Frame.concat(Frame.fromRows([]), none)]) {
      expect((yield* Effect.flip(Frame.check(plan)))._tag).toBe("InvalidPlan")
      expect((yield* Effect.flip(Frame.preview(plan, { rows: 0 })))._tag).toBe("InvalidPlan")
    }
  }))
})
