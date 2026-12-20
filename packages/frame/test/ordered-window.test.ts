import { expect, layer } from "@effect/vitest"
import { Frame, Time } from "@foldy/frame"
import { Deferred, Effect, Exit, Fiber, Stream } from "effect"
import { type Count, counts, history } from "../examples/ordered-window.ts"

const input = Frame.fromRows(counts)
const shuffled = [5, 6, 3, 0, 4, 2, 1].map(i => counts[i]!)
const asc = ($: Frame.Fields<Count>) => [$.id.asc()] as const

layer(Frame.local)("Ordered windows", it => {
  it.effect("keeps every reading, separates partitions and preserves zeros at gap boundaries", () => Effect.gen(function*() {
    const rows = yield* Frame.collect(history(input))
    expect(rows.map(r => r.copies)).toEqual([null, 4, null, null, 0, null, null])
    expect(rows.map(r => r.lastKnown)).toEqual([null, 4, 4, 4, 0, 0, null])
    expect(rows.map(r => r.nextKnown)).toEqual([4, 4, 0, 0, 0, null, null])
    expect(rows.map(r => r.twoBack)).toEqual([null, null, null, 4, null, null, null])
    expect(rows.map(r => r.next)).toEqual([4, null, null, 0, null, null, null])
    expect(rows.map(r => r.position)).toEqual([1, 2, 3, 4, 5, 6, 1])
    expect(yield* Frame.collect(history(Frame.fromRows<Count>([])))).toEqual([])
    const reordered = yield* Frame.collect(history(Frame.fromRows(shuffled)))
    expect(reordered).toEqual(shuffled.map(r => rows[r.id - 1]))
  }))

  it.effect("uses stable ties, nulls last and one position per occurrence, even for the same object", () => Effect.gen(function*() {
    const shared = { day: 2, id: "shared" }
    const source = Frame.fromRows([shared, { day: null, id: "end" }, { day: 2, id: "other" }, shared, { day: 3, id: "start" }])
    const plan = Frame.window(source, {
      partitionBy: () => [], orderBy: $ => [$.day.desc()],
      derive: ($, w) => ({
        n: w.rowNumber(), before: w.lag($.id), after: w.lead($.id, 2),
        far: w.lag($.id, Number.MAX_SAFE_INTEGER),
      }),
    })
    expect((yield* Frame.collect(plan)).map(r => [r.id, r.n, r.before, r.after, r.far])).toEqual([
      ["shared", 2, "start", "shared", null], ["end", 5, "shared", null, null],
      ["other", 3, "shared", "end", null], ["shared", 4, "other", null, null], ["start", 1, null, "other", null],
    ])
  }))

  it.effect("keeps false, empty strings and bigint, normalizes unfilled cells and preserves lag semantics", () => Effect.gen(function*() {
    type Row = { id: number; flag?: boolean | undefined; text?: string | null; n?: bigint }
    const rows = Frame.fromRows<Row>([{ id: 1 }, { id: 2, flag: false, text: "", n: 0n }, { id: 3, flag: undefined, text: null }])
    const query = rows.pipe(Frame.window({
      partitionBy: () => [], orderBy: $ => [$.id.asc()],
      derive: ($, w) => ({
        flag: w.forwardFill($.flag), text: w.backwardFill($.text), nextN: w.backwardFill($.n), previous: w.lag($.flag),
        following: w.lead($.flag), original: $.flag,
      }),
    }))
    expect((yield* Frame.collect(query)).map(r => [r.flag, r.text, r.nextN, r.previous, r.following, r.original])).toEqual([
      [null, "", 0n, null, false, undefined], [false, "", 0n, undefined, undefined, false],
      [false, null, null, false, null, undefined],
    ])
  }))

  it.effect("computes against the input projection, supports reuse and keeps exact values", () => Effect.gen(function*() {
    const tiny = 2 ** -54
    const plan = Frame.fromRows([{ id: 2, n: null }, { id: 1, n: 1 }, { id: 3, n: null }]).pipe(
      Frame.window({
        partitionBy: () => [], orderBy: $ => [$.id.asc()],
        derive: ($, w) => {
          const carried = w.forwardFill($.n.add(tiny))
          return { n: carried.sub(1), kept: $.n, twice: carried.sub(1).add(carried.sub(1)), later: w.lead($.n) }
        },
      }),
      Frame.window({ partitionBy: () => [], orderBy: $ => [$.id.asc()], derive: ($, w) => ({ past: w.lag($.n) }) }),
      Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }),
    )
    expect((yield* Frame.collect(plan)).map(r => [r.n, r.twice, r.kept, r.past])).toEqual([
      [tiny, 2 * tiny, null, tiny], [tiny, 2 * tiny, 1, null], [tiny, 2 * tiny, null, tiny],
    ])
  }))

  it.effect("looks only as far as the nearest known cell in selected branches", () => Effect.gen(function*() {
    const data = Frame.fromRows([{ id: 1, at: "bad" }, { id: 2, at: "2024-02-29" }, { id: 3, at: null }, { id: 4, at: "bad" }])
    const plan = data.pipe(Frame.window({
      partitionBy: () => [], orderBy: $ => [$.id.asc()],
      derive: ($, w) => ({
        known: Frame.ifElse($.id.eq(3), w.forwardFill(Time.parseDate($.at)), null),
        following: Frame.ifElse($.id.eq(2), w.backwardFill(Time.parseDate($.at)), null),
        shifted: Frame.ifElse($.id.eq(1), w.lead(Time.parseDate($.at)), null),
      }),
    }))
    expect((yield* Frame.collect(plan)).map(r => [r.known, r.following, r.shifted])).toEqual([
      [null, null, "2024-02-29"], [null, "2024-02-29", null], ["2024-02-29", null, null], [null, null, null],
    ])
  }))

  it.effect("validates offsets, scope and ownership without opening the source", () => Effect.gen(function*() {
    let reads = 0
    const source = Frame.fromEffect(Effect.sync(() => { reads++; return counts }))
    const view = Frame.explain(history(source))
    expect(view.requires).toEqual(expect.arrayContaining([
      "window.lag", "window.lead", "window.forwardFill", "window.backwardFill", "window.rowNumber",
    ]))
    yield* Frame.check(history(source))
    const invalid = [0, -1, 1.5, Infinity, NaN, 2 ** 53, "2" as never, null as never]
    for (const offset of invalid) {
      for (const direction of ["lag", "lead"] as const) {
        const plan = source.pipe(Frame.window({
          partitionBy: () => [], orderBy: asc, derive: ($, w) => ({ x: w[direction]($.copies, offset) }),
        }))
        expect(yield* Effect.flip(Frame.check(plan))).toBeInstanceOf(Frame.InvalidPlan)
        expect(yield* Effect.flip(Frame.preview(plan, { rows: 0 }))).toBeInstanceOf(Frame.InvalidPlan)
      }
    }
    let foreign!: Frame.Expr<number>, number!: Frame.Expr<number>
    input.pipe(Frame.window({
      partitionBy: () => [], orderBy: asc,
      derive: ($, w) => ({ x: foreign = $.id, y: number = w.rowNumber() }),
    }))
    for (const plan of [
      source.pipe(Frame.window({ partitionBy: () => [], orderBy: asc, derive: (_, w) => ({ v: w.forwardFill(foreign) }) })),
      source.pipe(Frame.window({ partitionBy: () => [], orderBy: asc, derive: () => ({ v: number }) })),
      source.pipe(Frame.window({ partitionBy: () => [], orderBy: asc, derive: ($, w) => ({ v: w.lead(w.backwardFill($.id)) }) })),
      source.pipe(Frame.window({ partitionBy: () => [], orderBy: asc, derive: (_, w) => ({ v: w.lag(w.rowNumber()) }) })),
    ]) expect(yield* Effect.flip(Frame.check(plan))).toBeInstanceOf(Frame.InvalidPlan)
    expect(reads).toBe(0)
  }))

  it.effect("reads a stream once, closes it and keeps typed failures", () => Effect.gen(function*() {
    let opens = 0, closes = 0
    const stream = Stream.unwrap(Effect.acquireRelease(Effect.sync(() => {
      opens++
      return Stream.fromIterable(shuffled)
    }), () => Effect.sync(() => { closes++ })))
    const report = history(Frame.fromStream(stream))
    yield* Frame.check(report)
    expect(opens).toBe(0)
    expect(yield* Frame.collect(report)).toEqual(yield* Frame.collect(history(Frame.fromRows(shuffled))))
    expect([opens, closes]).toEqual([1, 1])
    const failure = { _tag: "Unavailable" } as const
    const broken = Frame.fromStream(stream.pipe(Stream.concat(Stream.fail(failure))))
    expect(yield* Effect.flip(Frame.collect(history(broken)))).toBe(failure)
    expect([opens, closes]).toEqual([2, 2])
  }))

  it.effect("releases an interrupted input while buffering a partition", () => Effect.gen(function*() {
    const started = yield* Deferred.make<void>()
    let closed = false
    const input = Stream.unwrap(Effect.acquireRelease(
      Effect.succeed(Stream.fromArray(counts).pipe(Stream.concat(
        Stream.fromEffectDrain(Deferred.succeed(started, undefined).pipe(Effect.andThen(Effect.never))),
      ))),
      () => Effect.sync(() => { closed = true }),
    ))
    const job = Frame.collect(history(Frame.fromStream(input))).pipe(Effect.ensuring(Deferred.succeed(started, undefined)))
    const fiber = yield* Effect.forkScoped(job)
    yield* Deferred.await(started)
    yield* Fiber.interrupt(fiber)
    expect(Exit.hasInterrupts(yield* Fiber.await(fiber))).toBe(true)
    expect(closed).toBe(true)
  }))

  it.effect("fills a long reversed gap without repeated scans or recursion", () => Effect.gen(function*() {
    const size = 10_000
    let reads = 0
    const rows = Array.from({ length: size }, (_, id) => ({ id, get n() { reads++; return id === 0 ? 1 : null } })).reverse()
    const plan = Frame.fromRows(rows).pipe(Frame.window({
      partitionBy: () => [], orderBy: $ => [$.id.asc()],
      derive: ($, w) => {
        const value = w.forwardFill($.n)
        return { first: value, second: value }
      },
    }))
    const result = yield* Frame.collect(plan)
    expect(result.every(row => row.first === 1 && row.second === 1)).toBe(true)
    // Projecting the original fields and reading the shared window operand each visit a row once.
    expect(reads).toBe(2 * size)
  }))
})
