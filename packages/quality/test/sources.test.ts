import { expect, layer } from "@effect/vitest"
import { Frame, Text, Time } from "@foldy/frame"
import { Source } from "@foldy/io"
import { Quality } from "@foldy/quality"
import { Deferred, Effect, Exit, Fiber, Schema, Stream } from "effect"

layer(Frame.local)("Profile execution", it => {
  it.effect("rejects foreign expressions before reading and preserves strict parse errors", () => Effect.gen(function*() {
    let foreign!: Frame.Expr<string>
    Frame.select(Frame.fromRows([{ sku: "other" }]), $ => ({ saved: foreign = $.sku }))
    let opened = 0
    const input = Frame.fromEffect(Effect.sync(() => { opened++; return [{ date: "2026-02-30" }] }))
    const bad = input.pipe(Frame.derive(() => ({ sku: Text.trim(foreign) })))
    expect(yield* Effect.flip(bad.pipe(Quality.profile("sku")))).toBeInstanceOf(Frame.InvalidPlan)
    const strict = input.pipe(Frame.derive($ => ({ day: Time.parseDate($.date) })))
    yield* Frame.check(strict)
    expect(opened).toBe(0)
    expect(yield* Effect.flip(strict.pipe(Quality.profile("day")))).toMatchObject({
      _tag: "DataViolation", rule: "invalid-date",
    })
    expect(opened).toBe(1)
  }))

  it.effect("keeps CSV shape and schema errors even for unmeasured values", () => Effect.gen(function*() {
    const schema = Schema.Struct({ sku: Schema.String, fee: Schema.FiniteFromString })
    for (const [last, reason] of [["B", "shape"], ["B,bad", "schema"]] as const) {
      const bytes = Stream.make("sku,fee\nA,0\n", last).pipe(Stream.encodeText)
      const input = Source.csv({ bytes, name: "catalog.csv" }, { schema })
      expect(yield* Effect.flip(input.pipe(Quality.profile("sku")))).toMatchObject({
        _tag: "RecordError", reason, address: { file: "catalog.csv", record: 3, line: 3 },
      })
    }
  }))

  it.effect("releases a failing stream and returns its error without a partial profile", () => Effect.gen(function*() {
    const failure = { _tag: "Offline" } as const
    let opens = 0, closes = 0
    const input = Frame.fromStream(Stream.unwrap(Effect.acquireRelease(
      Effect.sync(() => {
        opens++
        return Stream.make({ sku: "A", fee: 0 }, { sku: "A", fee: null }).pipe(Stream.concat(Stream.fail(failure)))
      }),
      () => Effect.sync(() => { closes++ }),
    )))
    const request = input.pipe(Quality.profile("fee", "sku"))
    expect([opens, closes]).toEqual([0, 0])
    expect(yield* Effect.flip(request)).toBe(failure)
    expect([opens, closes]).toEqual([1, 1])
  }))

  it.effect("interruption releases a live stream awaiting another row", () => Effect.gen(function*() {
    const waiting = yield* Deferred.make<boolean>()
    let closed = false
    const tail = Stream.fromEffectDrain(Deferred.succeed(waiting, true).pipe(Effect.andThen(Effect.never)))
    const input = Frame.fromStream(Stream.unwrap(Effect.acquireRelease(
      Effect.succeed(Stream.succeed({ sku: "A" }).pipe(Stream.concat(tail))),
      () => Effect.sync(() => { closed = true }),
    )))
    const request = input.pipe(Quality.profile("sku"), Effect.ensuring(Deferred.succeed(waiting, false)))
    const fiber = yield* Effect.forkScoped(request)
    expect(yield* Deferred.await(waiting)).toBe(true)
    expect(closed).toBe(false)
    yield* Fiber.interrupt(fiber)
    expect(Exit.hasInterrupts(yield* Fiber.await(fiber))).toBe(true)
    expect(closed).toBe(true)
  }))
})
