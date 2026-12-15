import { expect, it, layer } from "@effect/vitest"
import { Context, Deferred, Effect, Fiber, Layer, Option, Schema, Sink, Stream } from "effect"
import { Executor, Frame, Rows, Series, Target } from "@foldy/frame"

const schema = Schema.Struct({ minutes: Schema.FiniteFromString }).pipe(Schema.encodeKeys({ minutes: "delay" }))
class Feed extends Context.Service<Feed, {
  readonly read: Effect.Effect<unknown, "offline">
}>()("test/execution/Feed") { }

layer(Frame.local)("Executing a plan", it => {
  it.effect("traces stream and snapshot boundaries without row values", () => Effect.gen(function*() {
    const plan = Frame.fromEffect(Effect.map(Effect.currentSpan, span => {
      const parent = Option.getOrUndefined(span.parent)
      return [{ name: span.name, parent: parent?._tag === "Span" ? parent.name : undefined, fields: [...span.attributes] }]
    }))
    expect(yield* Frame.run(plan, Sink.collect())).toEqual([
      { name: "Frame.stream", parent: "Frame.run", fields: [] },
    ])
    expect(yield* Frame.withMaterialized(plan, saved => Frame.collect(saved))).toEqual([
      { name: "Frame.materialize", parent: "Frame.withMaterialized", fields: [] },
    ])
  }).pipe(Effect.withTracerEnabled(true)))

  it.effect("defers data validation and accepts different source layers for the same plan", () => Effect.gen(function*() {
    let calls = 0
    const input = Frame.fromEffect(Feed.use(feed => feed.read), { schema })
    const plan = input.pipe(Rows.where($ => $.minutes.gt(5)))
    const rows = plan.pipe(Frame.collect({ maxRows: 2 }))
    const feed = Layer.succeed(Feed, { read: Effect.sync(() => [{ delay: String(6 + calls++) }]) })
    const offline = Layer.succeed(Feed, { read: Effect.fail("offline" as const) })

    expect(Frame.explain(input).nodes[0]).toMatchObject({ kind: "fromEffect", fields: ["minutes"] })
    yield* plan.pipe(Frame.check)
    expect(calls).toBe(0)
    expect(yield* rows.pipe(Effect.provide(feed))).toEqual([{ minutes: 6 }])
    expect(yield* plan.pipe(Frame.preview({ rows: 1 }), Effect.provide(feed))).toEqual([{ minutes: 7 }])
    expect(yield* rows.pipe(Effect.provide(offline), Effect.flip)).toBe("offline")
    expect(calls).toBe(2)
    const snapshot = yield* plan.pipe(Frame.materialize, Effect.provide(feed))
    expect(yield* snapshot.pipe(Frame.collect)).toEqual([{ minutes: 8 }])
    expect(yield* snapshot.pipe(Frame.series($ => $.minutes), Series.quantile(0.5, { method: "linear", empty: "null" }))).toBe(8)
    expect(calls).toBe(3)
  }))

  it.effect("withMaterialized releases the snapshot on success, failure and interruption", () => Effect.gen(function*() {
    let calls = 0
    const input = Frame.fromEffect(Effect.sync(() => [{ n: ++calls }]))
    const escaped = yield* input.pipe(Frame.withMaterialized(saved => Effect.gen(function*() {
      const first = yield* saved.pipe(Frame.collect)
      const second = yield* saved.pipe(Frame.preview({ rows: 1 }))
      expect(first).toEqual([{ n: 1 }])
      expect(second).toEqual(first)
      return saved
    })))
    expect(yield* escaped.pipe(Frame.collect, Effect.flip)).toMatchObject({ _tag: "ExpiredMaterialization" })

    const failed = yield* Frame.withMaterialized(input, saved => Effect.fail(saved)).pipe(Effect.flip)
    if ("_tag" in failed) return yield* failed
    expect(yield* failed.pipe(Frame.collect, Effect.flip)).toMatchObject({ _tag: "ExpiredMaterialization" })

    const acquired = yield* Deferred.make<Frame.Materialized<{ n: number }>>()
    const worker = yield* Frame.withMaterialized(input, saved =>
      Deferred.succeed(acquired, saved).pipe(Effect.andThen(Effect.never))).pipe(Effect.forkScoped)
    const active = yield* Deferred.await(acquired)
    expect(yield* Frame.collect(active)).toEqual([{ n: 3 }])
    yield* Fiber.interrupt(worker)
    expect(yield* active.pipe(Frame.collect, Effect.flip)).toMatchObject({ _tag: "ExpiredMaterialization" })
    expect(calls).toBe(3)
  }))

  it.effect("decodes the whole array before filtering and emitting the first row", () => Effect.gen(function*() {
    const rows = [{ delay: "3" }, { delay: "4" }]
    expect(yield* Frame.fromRows(rows, { schema }).pipe(Frame.collect())).toEqual([{ minutes: 3 }, { minutes: 4 }])
    for (const data of [{ delay: "3" }, [rows[0], {}]]) {
      const bad = Frame.fromEffect(Effect.succeed(data), { schema })
      yield* Frame.check(bad)
      expect(yield* bad.pipe(Frame.preview({ rows: 1 }), Effect.flip)).toBeInstanceOf(Schema.SchemaError)
    }
  }))

  it.effect("preserves identity, failures and early termination for already typed streams", () => Effect.gen(function*() {
    const row = { n: 1 }
    const failed = { _tag: "Disconnected" } as const
    const plan = Frame.fromStream(Stream.succeed(row).pipe(Stream.concat(Stream.fail(failed))))
    expect(Frame.explain(plan).nodes[0]?.fields).toEqual([])
    expect((yield* Frame.preview(plan, { rows: 1 }))[0]).toBe(row)
    expect(yield* Frame.collect(plan).pipe(Effect.flip)).toBe(failed)
    const snapshot = yield* Frame.materialize(Frame.fromStream(Stream.succeed(row)))
    expect(Frame.explain(snapshot).nodes[0]?.fields).toEqual(["n"])
  }))

  it.effect("lets the sink control demand, propagate its failures and close the input", () => Effect.gen(function*() {
    let closed = 0
    const source = Stream.unwrap(Effect.acquireRelease(
      Effect.succeed(Stream.make({ delay: "4" }, { delay: "not-a-number" })),
      () => Effect.sync(() => { closed++ }),
    ))
    const plan = Frame.fromStream(source, { schema })
    expect(yield* plan.pipe(Frame.run(Sink.take<typeof schema.Type>(1)))).toEqual([{ minutes: 4 }])
    expect(closed).toBe(1)
    const stop = { _tag: "SinkStopped" } as const
    expect(yield* Effect.flip(Frame.run(plan, Sink.forEach(() => Effect.fail(stop))))).toBe(stop)
    expect(closed).toBe(2)
    expect(yield* plan.pipe(Frame.run(Sink.drain), Effect.flip)).toBeInstanceOf(Schema.SchemaError)
    expect(closed).toBe(3)
  }))
})

it.effect("gives a minimal adapter no implicit access to local execution", () => Effect.gen(function*() {
  let calls = 0
  const minimal = Layer.succeed(Executor, Executor.make({
    check: () => Effect.void,
    execute: () => Effect.sync(() => { calls++; return [] }),
  }))
  const plan = Frame.fromEffect(Effect.die("must not read source"))
  const value = Series.fromValues([1, 2])
  const errors = yield* Effect.all([
    plan.pipe(Frame.write(Target.file("x", "unused")), Effect.flip),
    plan.pipe(Frame.run(Sink.drain), Effect.flip),
    plan.pipe(Frame.materialize, Effect.flip),
    value.pipe(Series.quantile(0.5, { method: "linear", empty: "null" }), Effect.flip),
  ]).pipe(Effect.provide(minimal))
  expect(errors.map(error => error._tag === "UnsupportedOperation" && error.operation)).toEqual([
    "frame.write", "frame.stream", "frame.materialize", "series.quantile",
  ])
  expect(calls).toBe(0)
}))

it.effect("shares a service through a layer and releases shared data before the service", () => Effect.gen(function*() {
  const events: string[] = []
  const layerFeed = Layer.effect(Feed, Effect.acquireRelease(
    Effect.sync(() => {
      events.push("open")
      return Feed.of({ read: Effect.sync(() => {
        events.push("read")
        return [{ delay: "3" }]
      }) })
    }),
    () => Effect.sync(() => { events.push("close") }),
  ))
  const calls = Frame.fromEffect(Feed.use(feed => feed.read), { schema })
  const program = Effect.gen(function*() {
    yield* calls.pipe(Frame.check)
    yield* calls.pipe(Frame.collect)
    const saved = yield* calls.pipe(Frame.withMaterialized(snapshot => Effect.gen(function*() {
      yield* Effect.all([Frame.collect(snapshot), Frame.preview(snapshot, { rows: 1 })], { concurrency: "unbounded" })
      return snapshot
    })))
    expect(yield* saved.pipe(Frame.collect, Effect.flip)).toMatchObject({ _tag: "ExpiredMaterialization" })
    expect(events).toEqual(["open", "read", "read"])
  })
  yield* program.pipe(Effect.provide(Layer.merge(Frame.local, layerFeed)))
  expect(events).toEqual(["open", "read", "read", "close"])
}))

it.effect("keeps layer construction failures typed and never starts the source", () => Effect.gen(function*() {
  const unavailable = { _tag: "Unavailable" } as const
  const broken = Layer.effect(Executor, Effect.fail(unavailable))
  const plan = Frame.fromEffect(Effect.die("unexpected read"))
  expect(yield* plan.pipe(Frame.collect, Effect.provide(broken), Effect.flip)).toBe(unavailable)
}))
