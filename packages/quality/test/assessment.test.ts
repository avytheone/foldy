import { expect, layer } from "@effect/vitest"
import { Frame, Text } from "@foldy/frame"
import { Quality, QualityRejected } from "@foldy/quality"
import { Effect } from "effect"

layer(Frame.local)("Quality decisions", it => {
  it.effect("reports every breach in stable order without reading again", () => Effect.gen(function*() {
    let reads = 0
    const input = Frame.fromEffect(Effect.sync(() => {
      reads++
      return [{ sku: "A", fee: null }, { sku: "A", fee: null }, { sku: "A", fee: 0 }, { sku: null, fee: 1 }]
    }))
    const profile = yield* input.pipe(Quality.profile("sku", "fee"))
    const sku = { required: true, unique: true, maxMissingRate: 0.25 }
    const fee = { maxMissingRate: 0.4 }
    const report = Quality.assess(profile, { columns: { sku, fee }, minRows: 5 })
    expect(report.passed).toBe(false)
    expect(report.violations).toEqual([
      { rule: "minRows", status: "fail", actual: 4, expected: 5 },
      { rule: "maxMissingRate", column: "fee", status: "fail", actual: 0.5, expected: 0.4 },
      { rule: "required", column: "sku", status: "fail", actual: 1, expected: 0 },
      { rule: "unique", column: "sku", status: "fail", actual: 2, expected: 0 },
    ])
    expect(report.checks.at(-1)).toEqual({ rule: "maxMissingRate", column: "sku", status: "pass", actual: 0.25, expected: 0.25 })
    expect(Quality.assess(profile, { minRows: 5, columns: { fee, sku } })).toEqual(report)
    const error = yield* Effect.flip(Quality.enforce(report))
    expect(error).toBeInstanceOf(QualityRejected)
    expect(error._tag).toBe("QualityRejected")
    expect(error.report).toBe(report)
    expect(reads).toBe(1)
  }))

  it.effect("separates a missing denominator from missing values and uniqueness", () => Effect.gen(function*() {
    const rules = { columns: { sku: { unique: true, maxMissingRate: 0 } } }
    const empty = yield* Quality.profile(Frame.fromRows<{ sku: string }>([]), "sku")
    const report = Quality.assess(empty, rules)
    expect(report).toEqual({
      passed: true, violations: [], checks: [
        { rule: "unique", status: "pass", column: "sku", actual: 0, expected: 0 },
        { rule: "maxMissingRate", status: "no-data", column: "sku", actual: null, expected: 0 },
      ],
    })
    yield* Quality.enforce(report)
    expect(Quality.assess(empty, { ...rules, minRows: 1 }).violations).toHaveLength(1)
    const missing = yield* Frame.fromRows([{ sku: null }, { sku: null }]).pipe(Quality.profile("sku"))
    const result = Quality.assess(missing, { minRows: 2, columns: { sku: { unique: true, maxMissingRate: 1 } } })
    expect(result.passed).toBe(true)
    yield* Quality.enforce(result)
    expect(Quality.assess(missing, rules).violations).toEqual([
      { rule: "maxMissingRate", column: "sku", status: "fail", actual: 1, expected: 0 },
    ])
  }))

  it.effect("diagnoses invalid policy limits separately from failures on valid rules", () => Effect.gen(function*() {
    const profile = yield* Frame.fromRows([{ sku: "A" }]).pipe(Quality.profile("sku"))
    for (const limit of [-1, 1.01, NaN, Infinity]) {
      expect(() => Quality.assess(profile, { columns: { sku: { maxMissingRate: limit } } })).toThrow(RangeError)
    }
    for (const minRows of [-1, 0.1, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => Quality.assess(profile, { minRows })).toThrow(RangeError)
    }
    for (const invalid of [null, [], false, "", { minimum: 1 }, { columns: [] }, { columns: { sku: { uniqe: true } } }]) {
      expect(() => Quality.assess(profile, invalid as never)).toThrow(TypeError)
    }
    expect(() => Quality.assess(profile, { columns: { wrong: { unique: true } } } as never)).toThrow(TypeError)
    expect(() => Quality.assess(profile, { columns: { sku: { required: "yes" } } } as never)).toThrow(TypeError)
  }))

  it.effect("compares compatible profiles by field name and diagnoses incompatible measurements", () => Effect.gen(function*() {
    const input = Frame.fromRows([{ sku: "a", fee: 1 }, { sku: "A", fee: null }, { sku: "C", fee: 1 }])
    const before = yield* Quality.profile(input, "sku", "fee")
    const after = yield* input.pipe(Frame.limit(2), Frame.derive($ => ({ sku: Text.upper($.sku) })), Quality.profile("fee", "sku"))
    const change = Quality.diff(before, after)
    expect(change).toEqual({
      _tag: "Difference", rateUnit: "fraction", rows: -1,
      columns: {
        sku: { known: -1, missing: 0, missingRate: 0, distinctKnown: -2, duplicates: 1 },
        fee: { known: -1, missing: 0, missingRate: 0.5 - 1 / 3, distinctKnown: 0, duplicates: -1 },
      },
    })
    const empty = yield* input.pipe(Frame.limit(0), Quality.profile("sku", "fee"))
    for (const diff of [Quality.diff(empty, before), Quality.diff(before, empty)]) {
      expect(diff).toMatchObject({ _tag: "Difference", columns: { sku: { missingRate: null } } })
    }
    const subset = yield* Quality.profile(input, "sku")
    for (const diff of [Quality.diff(before, subset), Quality.diff(subset, before)]) {
      expect(diff).toMatchObject({ _tag: "IncompatibleProfiles", reason: "columns" })
    }
    for (const reason of ["scope", "missingPolicy"] as const) {
      const other = { ...after, [reason]: "different" }
      expect(Quality.diff(before, other)).toMatchObject({ _tag: "IncompatibleProfiles", reason })
    }
  }))
})
