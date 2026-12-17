import { expect, layer } from "@effect/vitest"
import { Deferred, Effect, Fiber, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"

const arrival = Schema.Struct({ id: Schema.Number, route: Schema.String })
const arrivals = Array.from({ length: 6 }, (_, id) => ({ id, route: id % 2 === 0 ? "T7" : "M2" }))

layer(Frame.local)("Row addressing", it => {
  it.effect("matches Array.slice and preserves request order and repeated positions", () => Effect.gen(function*() {
    const source = Frame.fromRows(arrivals)
    const sliced = [source, source.pipe(Frame.where($ => $.id.gt(-1))), Frame.fromStream(Stream.fromIterable(arrivals), { schema: arrival })]
    const bounds = [
      [0], [2], [1, 4], [4, 1], [8, 10], [-3], [-4, -1], [-1, -4], [1, -2], [5, -2],
      [-4, 3], [-3, 2], [-99, 4], [-99, -99], [-3, 99], [-1, 0], [-Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
    ] as const
    for (const frame of sliced) {
      for (const [start, end] of bounds) {
        expect(yield* Frame.collect(frame.pipe(Frame.slice(start, end)))).toEqual(arrivals.slice(start, end))
      }
      expect(yield* Frame.collect(frame.pipe(Frame.takeAt([-1, 1, -4, 0, -1])))).toEqual([
        arrivals[5], arrivals[1], arrivals[2], arrivals[0], arrivals[5],
      ])
    }
  }))

  it.effect("returns all label matches and respects explicit time tie-breakers", () => Effect.gen(function*() {
    const journal = Frame.fromRows([
      { id: "b", time: 8, route: "T7", run: 1n },
      { id: "d", time: 7, route: "T7", run: 2n },
      { id: "a", time: 8, route: "T7", run: 1n },
      { id: "c", time: 6, route: "M2", run: 1n },
    ])
    const chronological = journal.pipe(Frame.orderBy($ => [$.time.asc(), $.id.asc()]))
    const take = chronological.pipe(Frame.takeAt([2, 3, 2]))
    expect((yield* Frame.collect(take)).map(row => row.id)).toEqual(["a", "b", "a"])
    const byRun = Frame.indexBy("route", "run")
    const labels: Array<[string, bigint]> = [["T7", 1n], ["M2", 1n], ["T7", 1n]]
    const locate = byRun.loc(labels)
    labels[0]![1] = 2n
    labels.reverse()
    expect((yield* Frame.collect(journal.pipe(locate))).map(row => row.id)).toEqual(["b", "a", "c", "b", "a"])
    const report = chronological.pipe(locate)
    expect((yield* Frame.collect(report)).map(row => row.id)).toEqual(["a", "b", "c", "a", "b"])
    expect((yield* Frame.preview(report, { rows: 3 })).map(row => row.id)).toEqual(["a", "b", "c"])
    expect(yield* Effect.flip(Frame.collect(report, { maxRows: 4 }))).toMatchObject({ _tag: "OutputLimitExceeded", maxRows: 4 })
  }))

  it.effect("distinguishes scalar types, skips missing labels and ignores unrelated fields", () => Effect.gen(function*() {
    type Entry = { id: string; label?: string | number | boolean | bigint | null | undefined }
    const untouched = { id: "numeric", label: 42, get payload(): never { throw new Error("unexpected non-key field") } }
    const journal = Frame.fromRows<Entry>([
      untouched, { id: "bigint", label: 42n }, { id: "string", label: "42" }, { id: "boolean", label: false },
      { id: "zero", label: -0 }, { id: "null", label: null }, { id: "undefined", label: undefined },
      { id: "absent" }, { id: "inherited", __proto__: { label: 42 } } as Entry,
      { id: "infinite", label: Infinity }, { id: "NaN", label: NaN },
    ])
    const locate = Frame.indexBy("label").loc([42n, "42", false, 42, 0, 42])
    const rows = yield* Frame.collect(journal.pipe(locate))
    expect(rows.map(row => row.id)).toEqual(["bigint", "string", "boolean", "numeric", "zero", "numeric"])
    expect(rows[3]).toBe(untouched)
    expect(rows[5]).toBe(untouched)
  }))

  it.effect("preserves exact fractions through indexing without coercing them to Float64 labels", () => Effect.gen(function*() {
    const step = 2 ** -54
    const journal = Frame.fromRows([{ id: "above", n: 1, delta: step }, { id: "equal", n: 1, delta: 0 }]).pipe(
      Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
      Frame.derive($ => ({ key: $.n.add($.delta) })),
    )
    expect((yield* Frame.collect(journal.pipe(Frame.indexBy("key").loc([1])))).map(row => row.id)).toEqual(["equal"])
    const rationalOnly = journal.pipe(Frame.indexBy("id").loc(["above"]))
    expect(yield* Effect.flip(Frame.collect(rationalOnly.pipe(Frame.indexBy("key").loc([1])))))
      .toMatchObject({ _tag: "DataViolation", rule: "missing-index-key" })
    const report = rationalOnly.pipe(Frame.slice(0, 1), Frame.takeAt([-1, 0]), Frame.select($ => ({ delta: $.key.sub(1) })))
    expect(yield* Frame.collect(report)).toEqual([{ delta: step }, { delta: step }])
  }))

  it.effect("checks options and schemas without reading and explains fields without revealing labels", () => Effect.gen(function*() {
    const journal = Frame.fromStream(Stream.fromEffect(Effect.die("unexpected source read")), { schema: arrival })
    const valid = journal.pipe(Frame.slice(1, -1), Frame.takeAt([0]), Frame.indexBy("route").loc(["private-route"]))
    yield* Frame.check(valid)
    const view = Frame.explain(valid)
    expect(view.nodes.map(({ kind, fields }) => [kind, fields])).toEqual([
      ["fromStream", ["id", "route"]], ["slice", ["id", "route"]], ["takeAt", ["id", "route"]], ["loc", ["id", "route"]],
    ])
    expect(JSON.stringify(view)).not.toContain("private-route")
    const invalid = [
      journal.pipe(Frame.slice(1.5, 2)), journal.pipe(Frame.slice(0, Number.MAX_SAFE_INTEGER + 1)),
      journal.pipe(Frame.takeAt([Infinity])), journal.pipe(Frame.indexBy("id").loc([NaN])),
      journal.pipe(Frame.indexBy("route", "route").loc([["T7", "M2"]])),
      journal.pipe(Frame.indexBy("route", "id").loc([["T7"] as unknown as [string, number]])),
      Frame.indexBy("missing").loc(["label"])(journal as unknown as Frame<{ missing: string }>),
    ]
    for (const query of invalid) expect(yield* Effect.flip(Frame.check(query))).toMatchObject({ _tag: "InvalidPlan" })
  }))

  it.effect("retains a closed schema on empty selections without opening a stream", () => Effect.gen(function*() {
    const left = Frame.fromRows([{ id: 0 }])
    const right = Frame.fromStream(Stream.fromEffect(Effect.die("empty queries must not read the source")), { schema: arrival })
    const options = { on: ["id"], how: "left", cardinality: "many-to-one" } as const
    const empty = Frame.fromRows([], { schema: arrival })
    for (const report of [empty.pipe(Frame.slice(-1)), right.pipe(Frame.slice(4, 2)), right.pipe(Frame.takeAt([])), right.pipe(Frame.indexBy("route").loc([]))]) {
      const joined = left.pipe(Frame.join(report, options))
      yield* Frame.check(joined)
      expect(yield* Frame.collect(joined)).toEqual([{ id: 0, route: null }])
    }
  }))

  it.effect("detects strict addressing failures before emitting rows even under a limit", () => Effect.gen(function*() {
    for (const journal of [Frame.fromRows(arrivals), Frame.fromStream(Stream.fromIterable(arrivals), { schema: arrival })]) {
      const cases = [
        [journal.pipe(Frame.takeAt([0, 6])), "position-out-of-bounds"],
        [journal.pipe(Frame.takeAt([0, -7])), "position-out-of-bounds"],
        [journal.pipe(Frame.indexBy("route").loc(["T7", "missing"])), "missing-index-key"],
      ] as const
      for (const [query, rule] of cases) {
        yield* Frame.check(query)
        const problem = { _tag: "DataViolation", rule }
        for (const rows of [0, 1]) expect(yield* Effect.flip(Frame.preview(query, { rows }))).toMatchObject(problem)
        expect(yield* Effect.flip(Frame.collect(query.pipe(Frame.limit(0))))).toMatchObject(problem)
        expect(yield* Effect.flip(Frame.collect(query, { maxRows: 0 }))).toMatchObject(problem)
        const read = Frame.stream(query).pipe(Stream.runForEach(() => Effect.die("unexpected partial result")))
        expect(yield* Effect.flip(read)).toMatchObject(problem)
      }
    }
  }))

  it.effect("closes sources without decoding the tail for positive slices and positions", () => Effect.gen(function*() {
    let opened = 0
    let closed = 0
    let decoded = 0
    const schema = arrival.pipe(Schema.middlewareDecoding(decode => Effect.gen(function*() {
      decoded++
      return yield* decode
    })))
    const source = Stream.unwrap(Effect.acquireRelease(
      Effect.sync(() => {
        opened++
        return Stream.make(arrivals[0], arrivals[1], arrivals[2], { id: "unexpected read", route: "T7" })
      }),
      () => Effect.sync(() => { closed++ }),
    ))
    const frame = Frame.fromStream(source, { schema })
    expect(yield* Frame.collect(frame.pipe(Frame.slice(1, 3)))).toEqual([arrivals[1], arrivals[2]])
    expect({ opened, closed, decoded }).toEqual({ opened: 1, closed: 1, decoded: 3 })
    const positions = [2, 0, 2]
    const take = Frame.takeAt(positions)
    positions[0] = 3
    const selected = frame.pipe(take)
    expect(yield* Frame.preview(selected, { rows: 1 })).toEqual([arrivals[2]])
    expect(yield* Frame.collect(selected)).toEqual([arrivals[2], arrivals[0], arrivals[2]])
    expect({ opened, closed, decoded }).toEqual({ opened: 3, closed: 3, decoded: 9 })
  }))

  it.effect("preserves source failures during addressing", () => Effect.gen(function*() {
    const disconnected = { _tag: "Disconnected" } as const
    const input = Stream.succeed(arrivals[0]).pipe(Stream.concat(Stream.fail(disconnected)))
    const frame = Frame.fromStream(input, { schema: arrival })
    for (const query of [frame.pipe(Frame.takeAt([0, 1])), frame.pipe(Frame.takeAt([-1])), frame.pipe(Frame.indexBy("route").loc(["T7"]))]) {
      expect(yield* Effect.flip(Frame.preview(query, { rows: 1 }))).toBe(disconnected)
    }
  }))

  it.effect("closes the stream before emitting groups and releases it on interrupted traversal", () => Effect.gen(function*() {
    let open = 0
    const finite = Stream.fromIterable(arrivals)
    const waiting = yield* Deferred.make<void>()
    const tail = Stream.fromEffectDrain(Deferred.succeed(waiting, undefined).pipe(Effect.andThen(Effect.never)))
    const withResource = (rows: typeof finite) => Stream.unwrap(Effect.acquireRelease(
      Effect.sync(() => { open++; return rows }),
      () => Effect.sync(() => { open-- }),
    ))
    const locate = Frame.indexBy("route").loc(["T7", "T7"])
    const report = Frame.fromStream(withResource(finite), { schema: arrival }).pipe(locate)
    const [first] = yield* Frame.stream(report).pipe(Stream.tap(() => Effect.sync(() => expect(open).toBe(0))), Stream.take(1), Stream.runCollect)
    expect(first).toEqual(arrivals[0])
    const blocked = Frame.fromStream(withResource(finite.pipe(Stream.concat(tail))), { schema: arrival }).pipe(locate)
    const fiber = yield* Effect.forkScoped(Frame.preview(blocked, { rows: 1 }))
    yield* Deferred.await(waiting)
    expect(open).toBe(1)
    yield* Fiber.interrupt(fiber)
    expect(open).toBe(0)
  }))
})
