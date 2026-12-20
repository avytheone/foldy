import { expect, layer } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { Quality, QualityRejected } from "@foldy/quality"
import { Deferred, Effect, Exit, Fiber, Sink, Stream } from "effect"
import { catalog, type CatalogRow, type Prepared, prepare, review, rules } from "../examples/catalog.ts"

const input = Frame.fromRows(catalog)
const corrected = catalog.map(row => {
  switch (row.id) {
    case 2: return { ...row, sku: "RL-8" }
    case 3: return { ...row, at: "2026-02-28T12:00:00Z" }
    case 4: return { ...row, sku: "M-4" }
    case 5: return { ...row, sku: "M-5" }
    default: return row
  }
})

function counted(rows: readonly CatalogRow[]) {
  const calls = { opens: 0, rows: 0, closes: 0 }
  const stream = Stream.unwrap(Effect.acquireRelease(Effect.sync(() => {
    calls.opens++
    return Stream.fromIterable(rows).pipe(Stream.tap(() => Effect.sync(() => { calls.rows++ })))
  }), () => Effect.sync(() => { calls.closes++ })))
  return { calls, frame: Frame.fromStream(stream) }
}

function destination() {
  const writes: Prepared[] = []
  let opens = 0
  const sink = Sink.suspend(() => {
    opens++
    return Sink.forEach((row: Prepared) => Effect.sync(() => { writes.push(row) }))
  })
  return { sink, writes, get opens() { return opens } }
}

layer(Frame.local)("Side B catalog", it => {
  it.effect("preserves all five records and distinguishes an invalid instant from an absent one", () => Effect.gen(function*() {
    const rows = yield* input.pipe(prepare, Frame.collect)
    expect(rows).toEqual([
      { id: 1, sku: "RL-7", delta: -2, magnitude: 2, fee: 0, at: "2026-03-01T20:59:00Z",
        instant: 1772398740000, invalidAt: false, day: "2026-03-01" },
      { id: 2, sku: "RL-7", delta: 0, magnitude: 0, fee: 0, at: "2026-03-01T21:00:00Z",
        instant: 1772398800000, invalidAt: false, day: "2026-03-02" },
      { id: 3, sku: "ORB", delta: 1, magnitude: 1, fee: 25, at: "2026-02-30T12:00:00Z",
        instant: null, invalidAt: true, day: null },
      { id: 4, sku: null, delta: null, magnitude: null, fee: 0, at: null,
        instant: null, invalidAt: false, day: null },
      { id: 5, sku: null, delta: 3, magnitude: 3, fee: 10, at: "2026-03-02T03:00:00+03:00",
        instant: 1772409600000, invalidAt: false, day: "2026-03-02" },
    ])
    expect(catalog[0]!.sku).toBe(" rl-7 ")
    expect(catalog[1]!.fee).toBeNull()
  }))

  it.effect("measures both improvements and regressions, identifies conflicts and refuses the batch", () => Effect.gen(function*() {
    const output = destination()
    const { before, after, impact, report, conflictIds, invalidAtIds, decision } = yield* review(input, output.sink)
    expect([before.rows, after.rows]).toEqual([5, 5])
    expect(before.columns).toEqual({
      sku: { known: 4, missing: 1, missingRate: 0.2, distinctKnown: 4, duplicates: 0 },
      fee: { known: 4, missing: 1, missingRate: 0.2, distinctKnown: 3, duplicates: 1 },
    })
    expect(after.columns).toEqual({
      sku: { known: 3, missing: 2, missingRate: 0.4, distinctKnown: 2, duplicates: 1 },
      fee: { known: 5, missing: 0, missingRate: 0, distinctKnown: 3, duplicates: 2 },
    })
    expect(impact).toEqual({
      _tag: "Difference", rows: 0, rateUnit: "fraction",
      columns: {
        sku: { known: -1, missing: 1, missingRate: 0.2, distinctKnown: -2, duplicates: 1 },
        fee: { known: 1, missing: -1, missingRate: -0.2, distinctKnown: 0, duplicates: 1 },
      },
    })
    expect(report.violations).toEqual([
      { rule: "required", column: "sku", status: "fail", actual: 2, expected: 0 },
      { rule: "unique", column: "sku", status: "fail", actual: 1, expected: 0 },
    ])
    expect(conflictIds).toEqual([1, 2])
    expect(invalidAtIds).toEqual([3])
    expect(decision).toBe("QualityRejected")
    const rejection = yield* Effect.flip(Quality.enforce(report))
    expect(rejection).toBeInstanceOf(QualityRejected)
    expect(rejection.report).toBe(report)
    expect(output.opens).toBe(0)
    expect(output.writes).toEqual([])
  }))

  it.effect("opens a stream once per standalone profile or snapshot and releases the snapshot", () => Effect.gen(function*() {
    const single = counted(catalog)
    const measure = single.frame.pipe(Quality.profile("sku", "fee"))
    expect(single.calls.opens).toBe(0)
    const before = yield* measure
    expect(single.calls).toEqual({ opens: 1, rows: 5, closes: 1 })
    const source = counted(catalog)
    const engine = yield* Frame.Executor
    let summaries = 0, diagnostics = 0
    let ensureClosed!: Effect.Effect<void, Frame.ExpiredMaterialization>
    const observer = Frame.Executor.of({
      ...engine,
      materialize: plan => engine.materialize(plan).pipe(Effect.tap(saved => Effect.sync(() => {
        ensureClosed = Effect.asVoid(saved.open)
      }))),
      execute: (plan, output) => {
        if (plan._tag === "Step" && plan.operation._tag === "Summarize") summaries++
        else diagnostics++
        return engine.execute(plan, output)
      },
    })
    const run = review(source.frame).pipe(Effect.provideService(Frame.Executor, observer))
    expect(source.calls.opens).toBe(0)
    const result = yield* run
    expect(result.before).toEqual(before)
    expect(result).toEqual(yield* review(input))
    expect(source.calls).toEqual({ opens: 1, rows: 5, closes: 1 })
    expect([summaries, diagnostics]).toEqual([2, 2])
    expect(yield* Effect.flip(ensureClosed)).toBeInstanceOf(Frame.ExpiredMaterialization)
  }))

  it.effect("runs the same rules on a valid catalog and writes the exact rows checked", () => Effect.gen(function*() {
    let reads = 0
    const changing = Frame.fromEffect(Effect.sync(() => ++reads === 1 ? corrected : catalog))
    const output = destination()
    const result = yield* review(changing, output.sink)
    expect(result.decision).toBe("accepted")
    expect(result.report).toEqual(Quality.assess(result.after, rules))
    yield* Quality.enforce(result.report)
    expect(result.conflictIds).toEqual([])
    expect(result.invalidAtIds).toEqual([])
    expect(output.opens).toBe(1)
    expect(output.writes).toEqual(yield* Frame.fromRows(corrected).pipe(prepare, Frame.collect))
    expect(output.writes.map(row => row.id)).toEqual([1, 2, 3, 4, 5])
    expect(output.writes.map(row => row.sku)).toEqual(["RL-7", "RL-8", "ORB", "M-4", "M-5"])
    expect(reads).toBe(1)
  }))

  it.effect("keeps a write error distinct from a rule violation", () => Effect.gen(function*() {
    const error = { _tag: "StorageFull" } as const
    const source = counted(corrected)
    const output = Sink.forEach(() => Effect.fail(error))
    expect(yield* Effect.flip(review(source.frame, output))).toBe(error)
    expect(source.calls).toEqual({ opens: 1, rows: 5, closes: 1 })
  }))

  it.effect("rejects an empty catalog without opening a destination", () => Effect.gen(function*() {
    const output = destination()
    const { before, after, report, decision } = yield* review(Frame.fromRows<CatalogRow>([]), output.sink)
    expect(before).toEqual(after)
    expect(before.columns.sku.missingRate).toBeNull()
    expect(report.violations).toEqual([{ rule: "minRows", status: "fail", actual: 0, expected: 1 }])
    expect(decision).toBe("QualityRejected")
    expect(output.opens).toBe(0)
  }))

  it.effect("a source failure cannot produce a decision or open the destination", () => Effect.gen(function*() {
    const error = { _tag: "FeedDown" } as const
    const source = Frame.fromStream(Stream.fromIterable(catalog).pipe(Stream.concat(Stream.fail(error))))
    const output = destination()
    expect(yield* Effect.flip(review(source, output.sink))).toBe(error)
    expect(output.opens).toBe(0)
  }))

  it.effect("cancelling while taking a snapshot closes the stream without writing", () => Effect.gen(function*() {
    const waiting = yield* Deferred.make<boolean>()
    let closed = false
    const stream = Stream.unwrap(Effect.acquireRelease(
      Effect.succeed(Stream.fromIterable(catalog).pipe(Stream.concat(
        Stream.fromEffectDrain(Deferred.succeed(waiting, true).pipe(Effect.andThen(Effect.never))),
      ))),
      () => Effect.sync(() => { closed = true }),
    ))
    const output = destination()
    const run = review(Frame.fromStream(stream), output.sink).pipe(Effect.ensuring(Deferred.succeed(waiting, false)))
    const fiber = yield* Effect.forkScoped(run)
    expect(yield* Deferred.await(waiting)).toBe(true)
    yield* Fiber.interrupt(fiber)
    expect(Exit.hasInterrupts(yield* Fiber.await(fiber))).toBe(true)
    expect(closed).toBe(true)
    expect(output.opens).toBe(0)
  }))
})
