import { expect, layer } from "@effect/vitest"
import { Frame, Num } from "@foldy/frame"
import { Quality } from "@foldy/quality"
import { Effect, Stream } from "effect"

layer(Frame.local)("Quality.profile", it => {
  it.effect("executes a single global summary and never exports source rows", () => Effect.gen(function*() {
    let reads = 0
    const input = Frame.fromEffect(Effect.sync(() => {
      reads++
      return [{ sku: "private", fee: 0 }, { sku: "private", fee: null }]
    }))
    const engine = yield* Frame.Executor
    let requests = 0
    const observe = Frame.Executor.make({
      check: engine.check,
      execute: (plan, output) => {
        requests++
        expect(plan._tag).toBe("Step")
        if (plan._tag !== "Step" || plan.operation._tag !== "Summarize") throw new Error("Expected one summary")
        expect(plan.operation.keys).toBeNull()
        expect(plan.operation.columns).toHaveLength(5)
        expect(plan.input._tag).toBe("Rows")
        expect(output).toEqual({ _tag: "Collect", maxRows: 1 })
        return engine.execute(plan, output)
      },
    })
    const measure = input.pipe(Quality.profile("sku", "fee"), Effect.provideService(Frame.Executor, observe))
    expect([reads, requests]).toEqual([0, 0])
    const result = yield* measure
    expect(result).toEqual({
      scope: "all", missingPolicy: "nullish", rows: 2,
      columns: {
        sku: { known: 2, missing: 0, missingRate: 0, distinctKnown: 1, duplicates: 1 },
        fee: { known: 1, missing: 1, missingRate: 0.5, distinctKnown: 1, duplicates: 0 },
      },
    })
    expect(JSON.stringify(result)).not.toContain("private")
    expect([reads, requests]).toEqual([1, 1])
    expect(yield* measure).toEqual(result)
    expect([reads, requests]).toEqual([2, 2])
  }))

  it.effect("preserves selected names for empty inputs, including unusual property names", () => Effect.gen(function*() {
    type Row = { rows: number; constructor: string; ["__proto__"]: string; known0: boolean }
    const empty = Frame.fromRows<Row>([])
    const profile = yield* Quality.profile(empty, "rows", "constructor", "__proto__", "known0")
    expect(profile.rows).toBe(0)
    expect(Object.keys(profile.columns)).toEqual(["rows", "constructor", "__proto__", "known0"])
    for (const column of Object.values(profile.columns)) {
      expect(column).toEqual({ known: 0, missing: 0, missingRate: null, distinctKnown: 0, duplicates: 0 })
    }
    const data = Frame.fromRows<Row>([{ rows: 0, constructor: "", ["__proto__"]: "key", known0: false }])
    const actual = yield* data.pipe(Quality.profile("rows", "constructor", "__proto__", "known0"))
    for (const column of Object.values(actual.columns)) expect(column.known).toBe(1)
    expect(Object.hasOwn(actual.columns, "__proto__")).toBe(true)
  }))

  it.effect("counts repeats beyond the first and preserves falsy scalar families", () => Effect.gen(function*() {
    type Row = { id: string | null; value?: string | number | boolean | bigint | null | undefined; blank?: null | undefined }
    const rows: Row[] = [
      { id: "A", value: 0, blank: null }, { id: "A", value: false }, { id: "A", value: "", blank: undefined },
      { id: null, value: 0n }, { id: null, value: null }, { id: null }, { id: null, value: undefined },
    ]
    const result = yield* Quality.profile(Frame.fromStream(Stream.fromArray(rows)), "id", "value", "blank")
    expect(result.columns.id).toEqual({ known: 3, missing: 4, missingRate: 4 / 7, distinctKnown: 1, duplicates: 2 })
    expect(result.columns.value).toEqual({ known: 4, missing: 3, missingRate: 3 / 7, distinctKnown: 4, duplicates: 0 })
    expect(result.columns.blank).toEqual({ known: 0, missing: 7, missingRate: 1, distinctKnown: 0, duplicates: 0 })
  }))

  it.effect("rejects malformed or repeated names before opening a source", () => Effect.gen(function*() {
    let reads = 0
    const input = Frame.fromEffect(Effect.sync(() => { reads++; return [{ id: 1 }] }))
    for (const names of [[], ["id", "id"], [""], [42]]) {
      const bad = Quality.profile(input, ...names as ["id"])
      expect(yield* Effect.flip(bad)).toBeInstanceOf(Frame.InvalidPlan)
    }
    expect(reads).toBe(0)
  }))

  it.effect("measures exact intermediate values and keeps input names separate from aggregate slots", () => Effect.gen(function*() {
    const data = Frame.fromRows([{ k0: -1, d0: 2 ** -54 }, { k0: -1, d0: 0 }])
    const prepared = data.pipe(Frame.derive($ => ({ rows: Num.abs($.k0.sub($.d0)) })))
    const measure = Quality.profile("rows", "k0", "d0")
    const floating = yield* prepared.pipe(measure)
    const exact = yield* prepared.pipe(Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" }), measure)
    expect(floating.columns.rows.duplicates).toBe(1)
    expect(exact.columns.rows.duplicates).toBe(0)
    expect(exact.columns.k0.duplicates).toBe(1)
    expect(exact.columns.d0.duplicates).toBe(0)
  }))

  it.effect("does not turn a malformed executor result into an acceptance decision", () => Effect.gen(function*() {
    const request = Frame.fromRows([{ sku: "A" }]).pipe(Quality.profile("sku"))
    for (const result of [[], [{}], [{ rows: 1 }], [{ rows: 1, k0: 2, d0: 2 }], [{ rows: 1, k0: 0, d0: 1 }]]) {
      const broken = Frame.Executor.make({ check: () => Effect.void, execute: () => Effect.succeed(result) })
      const error = yield* request.pipe(Effect.provideService(Frame.Executor, broken), Effect.flip)
      expect(error).toBeInstanceOf(Frame.ExecutionFailed)
    }
  }))
})
