import { expect, layer } from "@effect/vitest"
import { Effect, Schema, Stream } from "effect"
import { Agg, Columns, Frame, Rows, Series } from "@foldy/frame"

layer(Frame.local)("Stream operations", it => {
  it.effect("limit stops before the next record even if a later filter drops the last row", () => Effect.gen(function*() {
    const schema = Schema.Struct({ delay: Schema.Number })
    const journal = Frame.fromStream(Stream.make(
      { delay: 0 }, { delay: 2 }, { delay: 4 }, { delay: "unexpected decode of the next record" },
    ), { schema })
    const read = Frame.stream(journal.pipe(
      Rows.where($ => $.delay.gt(0)),
      Frame.limit(2),
      Rows.where($ => $.delay.lt(4)),
      Frame.limit(3),
    )).pipe(Stream.runCollect)

    expect(yield* read).toEqual([{ delay: 2 }])
    expect(yield* read).toEqual([{ delay: 2 }])
  }))

  it.effect("unpivot reads only the requested cell and preserves the prefix on a later cell error", () => Effect.gen(function*() {
    type Shifts = { readonly morning: number; readonly evening: number }
    const schema = Schema.declare((row): row is Shifts =>
      typeof row === "object" && row !== null && Object.hasOwn(row, "morning") && Object.hasOwn(row, "evening")
    )
    const broken = new Error("evening cell unavailable")
    const source = Stream.succeed({ morning: 4, get evening(): number { throw broken } })
    const shifts = Frame.fromStream(source, { schema }).pipe(
      Frame.unpivot({ columns: ["morning", "evening"], namesTo: "shift", valuesTo: "delay" }),
    )
    const read = Frame.stream(shifts)

    expect(yield* read.pipe(Stream.take(1), Stream.runCollect)).toEqual([{ shift: "morning", delay: 4 }])
    const prefix: string[] = []
    const error = yield* Effect.flip(read.pipe(Stream.runForEach(row => Effect.sync(() => { prefix.push(row.shift) }))))
    expect(error).toMatchObject({ _tag: "ExecutionFailed", cause: broken })
    expect(prefix).toEqual(["morning"])
  }))

  it.effect("validates a group value before reading the next record", () => Effect.gen(function*() {
    const schema = Schema.Struct({ route: Schema.String, delay: Schema.Number })
    const source = Stream.succeed({ route: "T7", delay: Infinity }).pipe(
      Stream.concat(Stream.fail("log interrupted after the first row")),
    )
    const report = Frame.fromStream(source, { schema }).pipe(
      Frame.groupBy($ => ({ line: $.route })),
      Frame.summarize($ => ({ delay: Agg.sum($.delay) })),
    )

    expect(yield* Effect.flip(Frame.collect(report))).toMatchObject({
      _tag: "DataViolation", rule: "non-finite-aggregate-input",
    })
  }))

  it.effect("an open snapshot retains names from a prefix even when filtered out", () => Effect.gen(function*() {
    const schema = Schema.StructWithRest(Schema.Struct({ route: Schema.String }), [Schema.Record(Schema.String, Schema.String)])
    const source = Stream.succeed({ route: "M2", label: "Circle Line" }).pipe(Stream.concat(Stream.fail("unexpected read of the tail")))
    const first = Frame.fromStream(source, { schema })
    const later = Frame.fromStream(Stream.fail("unexpected read of the second shift"), { schema })
    for (const journal of [first, Frame.concat(first, later)]) {
      const prefix = journal.pipe(Frame.limit(1), Rows.where<{ route: string }>($ => $.route.eq("T7")))
      const directory = yield* Frame.materialize(prefix)
      expect(yield* Frame.collect(directory)).toEqual([])
      const report = Frame.fromRows([{ route: "T7" }]).pipe(Frame.join(directory, { on: ["route"], how: "left", cardinality: "many-to-one" }))
      expect(yield* Frame.stream(report).pipe(Stream.runCollect)).toEqual([{ route: "T7", label: null }])
    }
  }))

  it.effect("concat checks observed columns in open streams and defers opening the next shift", () => Effect.gen(function*() {
    const schema = Schema.Record(Schema.String, Schema.String)
    const shift = (...rows: Array<Record<string, string>>) => Frame.fromStream(Stream.fromArray(rows), { schema })
    const same = Frame.concat(shift({ route: "M2" }), shift({ route: "T7" }))
    expect(yield* Frame.collect(same)).toEqual([{ route: "M2" }, { route: "T7" }])
    const incompatible = Frame.concat(same, shift({ line: "T2" }))
    expect(yield* Frame.preview(incompatible, { rows: 1 })).toEqual([{ route: "M2" }])
    expect(yield* Effect.flip(Frame.preview(incompatible, { rows: 3 }))).toMatchObject({ _tag: "InvalidPlan" })
    const seen: object[] = []
    const read = Stream.runForEach(Frame.stream(incompatible), row => Effect.sync(() => { seen.push(row) }))
    expect(yield* Effect.flip(read)).toMatchObject({ _tag: "InvalidPlan" })
    expect(seen).toEqual([{ route: "M2" }, { route: "T7" }])
    expect(yield* Effect.flip(Frame.collect(incompatible))).toMatchObject({ _tag: "InvalidPlan" })

    const complete = { route: "M2", label: "Circle Line" }
    const partial = { route: "T7" }
    const missing = Frame.concat(shift(complete), shift(partial))
    expect(yield* Frame.preview(missing, { rows: 2 })).toEqual([complete, partial])
    expect(yield* Effect.flip(Frame.collect(missing))).toMatchObject({ _tag: "InvalidPlan" })
    const later = { label: "Tram" }
    expect(yield* Frame.collect(Frame.concat(shift(complete), shift(partial, later)))).toEqual([complete, partial, later])
  }))

  it.effect("pivot and diff compare streamed shifts and concat skips unnecessary summaries", () => Effect.gen(function*() {
    const schema = Schema.Struct({ route: Schema.String, kind: Schema.String, n: Schema.Number })
    const sheet = <E>(rows: Stream.Stream<unknown, E>) => Frame.fromStream(rows, { schema }).pipe(
      Frame.pivot({ index: ["route"], columns: "kind", values: "n", levels: ["measured", "missing"], fill: 0 }),
    )
    const first = { route: "M2", kind: "measured", n: 4 }
    const before = sheet(Stream.succeed(first))
    const after = sheet(Stream.make(first, { route: "M2", kind: "missing", n: 2 }))
    const changes = Frame.diff(before, after, { key: ["route"], compare: ["missing"] })
    expect(yield* Frame.stream(changes).pipe(Stream.runCollect)).toEqual([
      { kind: "changed", key: { route: "M2" }, before: { missing: 0 }, after: { missing: 2 } },
    ])

    const duplicate = Stream.make(first, first).pipe(Stream.concat(Stream.fail("late interruption")))
    const both = Frame.concat(before, sheet(duplicate))
    expect(yield* Frame.preview(both, { rows: 1 })).toEqual([{ route: "M2", measured: 4, missing: 0 }])
    expect(yield* Effect.flip(Frame.collect(both))).toMatchObject({ _tag: "DataViolation", rule: "duplicate-pivot-cell" })
  }))

  it.effect("streams regular numbers but compares and computes quantiles on the exact difference", () => Effect.gen(function*() {
    const schema = Schema.Struct({ n: Schema.Number })
    const boundary = 2 ** 53
    const report = Frame.fromStream(Stream.succeed({ n: boundary }), { schema }).pipe(
      Columns.derive($ => ({ next: $.n.add(1) })),
      Columns.derive($ => ({ delta: $.next.sub($.n), greater: $.next.gt($.n) })),
      Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
    )
    expect(yield* Frame.stream(report).pipe(Stream.runCollect)).toEqual([{ n: boundary, next: boundary, delta: 1, greater: true }])
    expect(yield* Series.quantile(Frame.series(report, $ => $.delta), 0.5, { method: "linear", empty: "null" })).toBe(1)
  }))
})
