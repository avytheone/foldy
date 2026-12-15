import { expect, layer } from "@effect/vitest"
import { Context, Deferred, Effect, Exit, Fiber, Option, Schema, Stream } from "effect"
import { Columns, Frame, Rows } from "@foldy/frame"

const arrival = Schema.Struct({ minutes: Schema.Number })

layer(Frame.local)("Frames from streams", it => {
  it.effect("check and explain know decoded columns without reads or services", () => Effect.gen(function*() {
    class Journal extends Context.Service<Journal, { raw_minutes: string }>()("test/stream/Journal") { }
    class Scale extends Context.Service<Scale, number>()("test/stream/Scale") { }
    let opened = 0
    let decoded = 0
    const source = Stream.fromEffect(Effect.tap(Journal, () => Effect.sync(() => { opened++ })))
    const minutes = Schema.NumberFromString.pipe(Schema.middlewareDecoding(decode => Effect.gen(function*() {
      const value = yield* decode
      const scale = yield* Scale
      decoded++
      return Option.map(value, number => number * scale)
    })))
    const schema = Schema.Struct({ minutes }).pipe(Schema.encodeKeys({ minutes: "raw_minutes" }))
    const frame = Frame.fromStream(source, { schema })
    const query = frame.pipe(Columns.select($ => ({ adjusted: $.minutes.add(1) })))
    const read = Frame.stream(query).pipe(Stream.runCollect)
    const view = Frame.explain(frame)

    expect(view.nodes.find(node => node.id === view.root)?.fields).toEqual(["minutes"])
    yield* Frame.check(query)
    expect({ opened, decoded }).toEqual({ opened: 0, decoded: 0 })

    expect(yield* read.pipe(
      Effect.provideService(Journal, { raw_minutes: "7" }),
      Effect.provideService(Scale, 3),
    )).toEqual([{ adjusted: 22 }])
    expect({ opened, decoded }).toEqual({ opened: 1, decoded: 1 })
  }))

  it.effect("take, preview and limit skip the second record in the same chunk and close the source", () => Effect.gen(function*() {
    let decoded = 0
    let opened = 0
    let closed = 0
    const schema = arrival.pipe(Schema.middlewareDecoding(decode => Effect.gen(function*() {
      decoded++
      return yield* decode
    })))
    const rows = Stream.make({ minutes: 7 }, { minutes: "missing measurement" })
    const source = Stream.unwrap(Effect.acquireRelease(
      Effect.sync(() => { opened++; return rows }),
      () => Effect.sync(() => { closed++ }),
    ))
    const frame = Frame.fromStream(source, { schema })
    const reads = [
      Frame.stream(frame).pipe(Stream.take(1), Stream.runCollect),
      Frame.preview(frame, { rows: 1 }),
      Frame.collect(frame.pipe(Frame.limit(1))),
    ]
    for (const [index, read] of reads.entries()) {
      expect(yield* read).toEqual([{ minutes: 7 }])
      expect({ opened, closed, decoded }).toEqual({ opened: index + 1, closed: index + 1, decoded: index + 1 })
    }

    const prefix: number[] = []
    const readAll = Frame.stream(frame).pipe(Stream.runForEach(row => Effect.sync(() => { prefix.push(row.minutes) })))
    expect(yield* Effect.flip(readAll)).toBeInstanceOf(Schema.SchemaError)
    expect(prefix).toEqual([7])
    expect({ opened, closed, decoded }).toEqual({ opened: 4, closed: 4, decoded: 5 })
  }))

  it.effect("preserves source errors, discards partial collects and emits no rows from an interrupted sort", () => Effect.gen(function*() {
    const disconnected = { _tag: "Disconnected", station: "M2" } as const
    const source = Stream.succeed({ minutes: 9 }).pipe(Stream.concat(Stream.fail(disconnected)))
    const frame = Frame.fromStream(source, { schema: arrival })
    const sorted = frame.pipe(Rows.orderBy($ => [$.minutes.asc()]))
    expect(yield* Effect.flip(Frame.collect(frame))).toBe(disconnected)

    for (const [query, expected] of [[frame, [9]], [sorted, []]] as const) {
      const prefix: number[] = []
      const read = Frame.stream(query).pipe(Stream.runForEach(row => Effect.sync(() => { prefix.push(row.minutes) })))
      expect(yield* Effect.flip(read)).toBe(disconnected)
      expect(prefix).toEqual(expected)
    }
  }))

  it.effect("interruption closes the source while waiting for the next record", () => Effect.gen(function*() {
    const waiting = yield* Deferred.make<boolean>()
    let released = false
    const tail = Stream.fromEffectDrain(Deferred.succeed(waiting, true).pipe(Effect.andThen(Effect.never)))
    const source = Stream.unwrap(Effect.acquireRelease(
      Effect.succeed(Stream.succeed({ minutes: 7 }).pipe(Stream.concat(tail))),
      () => Effect.sync(() => { released = true }),
    ))
    const frame = Frame.fromStream(source, { schema: arrival })
    const prefix: number[] = []
    const read = Frame.stream(frame).pipe(
      Stream.runForEach(row => Effect.sync(() => { prefix.push(row.minutes) })),
      Effect.ensuring(Deferred.succeed(waiting, false)),
    )
    const fiber = yield* Effect.forkScoped(read)
    const reachedTail = yield* Deferred.await(waiting)
    const releasedWhileWaiting = released
    yield* Fiber.interrupt(fiber)

    expect(reachedTail).toBe(true)
    expect(releasedWhileWaiting).toBe(false)
    expect(prefix).toEqual([7])
    expect(Exit.hasInterrupts(yield* Fiber.await(fiber))).toBe(true)
    expect(released).toBe(true)
  }))

  it.effect("zero preview and limit skip subscription and maxRows reads one extra output row", () => Effect.gen(function*() {
    let opened = 0
    let decoded = 0
    const schema = arrival.pipe(Schema.middlewareDecoding(decode => Effect.gen(function*() {
      decoded++
      return yield* decode
    })))
    const frame = Frame.fromStream(Stream.unwrap(Effect.sync(() => {
      opened++
      return Stream.make({ minutes: 0 }, { minutes: 7 }, { minutes: 9 }, { minutes: "unexpected read" })
    })), { schema }).pipe(Rows.where($ => $.minutes.gt(0)))
    const empty = frame.pipe(Frame.limit(0))

    expect(yield* Frame.preview(frame, { rows: 0 })).toEqual([])
    expect(yield* Frame.collect(empty)).toEqual([])
    expect(yield* Frame.stream(empty).pipe(Stream.runCollect)).toEqual([])
    expect({ opened, decoded }).toEqual({ opened: 0, decoded: 0 })

    for (const maxRows of [0, 1]) {
      decoded = 0
      expect(yield* Effect.flip(Frame.collect(frame, { maxRows }))).toMatchObject({ _tag: "OutputLimitExceeded", maxRows })
      expect(decoded).toBe(maxRows + 2)
    }
    expect(opened).toBe(2)
  }))

  it.effect("streams reopen on each read and snapshot queries share one run and one decode", () => Effect.gen(function*() {
    let opened = 0
    let decoded = 0
    const schema = arrival.pipe(Schema.middlewareDecoding(decode => Effect.gen(function*() {
      decoded++
      return yield* decode
    })))
    const frame = Frame.fromStream(Stream.fromEffect(Effect.sync(() => ({ minutes: ++opened }))), { schema })
    const read = Frame.stream(frame).pipe(Stream.runCollect)
    expect(yield* read).toEqual([{ minutes: 1 }])
    expect(yield* read).toEqual([{ minutes: 2 }])

    const snapshot = yield* Frame.materialize(frame)
    expect(yield* Frame.preview(snapshot, { rows: 1 })).toEqual([{ minutes: 3 }])
    expect(yield* Frame.stream(snapshot.pipe(Columns.select($ => ({ seconds: $.minutes.mul(60) })))).pipe(Stream.runCollect))
      .toEqual([{ seconds: 180 }])
    expect({ opened, decoded }).toEqual({ opened: 3, decoded: 3 })
  }))

  it.effect("concat, distinct, unpivot and many-to-one joins emit a prefix without reading the tail", () => Effect.gen(function*() {
    const schema = Schema.Struct({ route: Schema.String, morning: Schema.Number, evening: Schema.Number })
    const first = { route: "M2", morning: 7, evening: 9 }
    const next = { route: "M2", morning: 3, evening: 5 }
    const journal = Frame.fromStream(Stream.make(first, first, next).pipe(
      Stream.concat(Stream.fail("interruption at the end of the first shift")),
    ), { schema })
    const later = Frame.fromStream(Stream.fail("opened the second shift too early"), { schema })
    const directory = Frame.fromStream(Stream.succeed({ route: "M2", label: "Circle Line" }), {
      schema: Schema.Struct({ route: Schema.String, label: Schema.String }),
    })
    const report = Frame.concat(journal, later).pipe(
      Frame.distinct(),
      Frame.unpivot({ columns: ["morning", "evening"], namesTo: "shift", valuesTo: "minutes" }),
      Frame.join(directory, { on: ["route"], how: "left", cardinality: "many-to-one" }),
    )
    expect(yield* Frame.stream(report).pipe(Stream.take(3), Stream.runCollect)).toEqual([
      { route: "M2", shift: "morning", minutes: 7, label: "Circle Line" },
      { route: "M2", shift: "evening", minutes: 9, label: "Circle Line" },
      { route: "M2", shift: "morning", minutes: 3, label: "Circle Line" },
    ])
  }))
})
