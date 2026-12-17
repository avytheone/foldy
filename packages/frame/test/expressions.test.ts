import { expect, test } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { DataViolation, InvalidPlan } from "../src/errors.ts"
import { makeFields } from "../src/expr.ts"
import { compileExpr } from "../src/internal/scalar.ts"

const scope = Symbol()
const evaluate = (expression: Frame.Expr<unknown>, row: object) => compileExpr(expression, scope)(row)

test("compares without coercing strings or losing bigint precision", () => {
  const $ = makeFields<{ left: string; right: string; count: bigint; previous: bigint }>(scope)
  const row = { left: "9", right: "10", count: 9007199254740993n, previous: 9007199254740992n }

  expect(evaluate($.left.gt($.right), row)).toBe(true)
  expect(evaluate($.right.lt("2"), row)).toBe(true)
  expect(evaluate($.count.gte(Frame.literal(9007199254740993n)), row)).toBe(true)
  expect(evaluate($.count.lte($.previous), row)).toBe(false)
  expect(evaluate($.count.eq($.previous), row)).toBe(false)
})

test("evaluates both arithmetic operands against the same row", () => {
  const $ = makeFields<{ actual: number | null; planned: number; trips: number }>(scope)
  const perTrip = $.actual.sub($.planned).mul(2).add(1).div($.trips).toFloat64()
  const row = { actual: 16, planned: 10, trips: 2 }

  expect(evaluate(perTrip, row)).toBe(6.5)
  expect(evaluate(perTrip, { ...row, actual: null })).toBeNull()
  expect(evaluate(perTrip, { ...row, trips: null })).toBeNull()
})

test("div fails on zero while ratio returns null", () => {
  const $ = makeFields<{ amount: number | null; total: number | null }>(scope)
  const divide = compileExpr($.amount.div($.total), scope)
  const ratio = compileExpr(Frame.ratio($.amount, $.total), scope)
  const row = { amount: 6, total: 4 }

  expect(divide(row)).toBe(1.5)
  expect(ratio(row)).toBe(1.5)
  expect(() => divide({ ...row, total: -0 })).toThrow(DataViolation)
  expect(ratio({ ...row, total: 0 })).toBeNull()
  expect(ratio({ ...row, total: null })).toBeNull()
  expect(ratio({ ...row, amount: null })).toBeNull()
})

test("asString converts values and preserves null", () => {
  const $ = makeFields<{ value: number | null }>(scope)
  expect(evaluate($.value.asString(), { value: 2 })).toBe("2")
  expect(evaluate($.value.asString(), { value: 2.5 })).toBe("2.5")
  expect(evaluate($.value.asString(), { value: null })).toBeNull()
})

test("implements three-valued logic for and and or", () => {
  const $ = makeFields<{ a: boolean | null; b: boolean | null }>(scope)
  const and = compileExpr($.a.and($.b), scope)
  const or = compileExpr($.a.or($.b), scope)
  const cases = [
    [true, true, true, true], [true, false, false, true], [true, null, null, true],
    [false, true, false, true], [false, false, false, false], [false, null, false, null],
    [null, true, null, true], [null, false, false, null], [null, null, null, null],
  ] as const

  for (const [a, b, both, either] of cases) {
    expect([and({ a, b }), or({ a, b })]).toEqual([both, either])
  }
})

test("ifElse skips the unused branch and treats null as otherwise", () => {
  const $ = makeFields<{ useRecorded: boolean | null; recorded: number; total: number }>(scope)
  const recorded = Frame.ifElse($.useRecorded, $.recorded, $.recorded.div($.total))
  const estimated = Frame.ifElse($.useRecorded, $.recorded.div($.total), 0)
  const row = { useRecorded: true, recorded: 12, total: 0 }

  expect(evaluate(recorded, row)).toBe(12)
  expect(evaluate(estimated, { ...row, useRecorded: false })).toBe(0)
  expect(evaluate(estimated, { ...row, useRecorded: null })).toBe(0)
  expect(() => evaluate(recorded, { ...row, useRecorded: null })).toThrow(DataViolation)
})

test("validates references in the unused branch during compilation", () => {
  const own = makeFields<{ amount: number }>(scope)
  const foreign = makeFields<{ amount: number }>(Symbol())
  expect(() => compileExpr(Frame.ifElse(Frame.literal(true), own.amount, foreign.amount), scope))
    .toThrow(InvalidPlan)
})

test("distinguishes a nested zero from a null parent", () => {
  const $ = makeFields<{ details: { minutes: number } | null }>(scope)
  const present = { details: { minutes: 0 } }
  const missing = { details: null }

  expect(evaluate($.details.minutes.eq(0), present)).toBe(true)
  expect(evaluate($.details.minutes.isNotNull(), present)).toBe(true)
  expect(evaluate($.details.minutes, missing)).toBeNull()
  expect(evaluate($.details.minutes.eq(0), missing)).toBeNull()
  expect(evaluate($.details.minutes.eq(null), missing)).toBeNull()
  expect(evaluate($.details.minutes.isNull(), missing)).toBe(true)
})

test("reads own fields with prototype names and ignores inherited values", () => {
  const $ = makeFields<{
    toString: string
    details: { constructor: number; __proto__: number; inherited?: string }
  }>(scope)
  const details = Object.setPrototypeOf({ constructor: 3, ["__proto__"]: 9 }, { inherited: "not a field" })
  const row = { toString: "own", details }

  expect(evaluate($.toString.eq("own"), row)).toBe(true)
  expect(evaluate($.details.constructor.add($.details.__proto__), row)).toBe(12)
  expect(evaluate($.details.inherited, row)).toBeUndefined()
})

// These invalid expressions are type checks only.
function typecheck($: Frame.Fields<{
  minutes: number
  details: { minutes: number } | null
  name: string
  count: bigint
  flag: boolean
}>) {
  $.minutes.gte(Frame.literal(10)) satisfies Frame.Expr<boolean>
  $.details.minutes.toFloat64() satisfies Frame.Expr<number | null>
  Frame.ifElse($.flag, Frame.literal("closed"), 0) satisfies Frame.Expr<"closed" | 0>
  // @ts-expect-error a nullable parent makes the comparison nullable
  $.details.minutes.eq(0) satisfies Frame.Expr<boolean>
  // @ts-expect-error a string cannot be compared to a number for equality
  $.name.eq($.minutes)
  // @ts-expect-error bigint requires a bigint operand
  $.count.lt(1)
  // @ts-expect-error only numbers, bigints and strings support ordering
  $.flag.gt(false)
  // @ts-expect-error arithmetic expects number or null
  $.minutes.add($.name)
  // @ts-expect-error conversion expects number or null
  $.count.toFloat64()
  // @ts-expect-error a numeric expression cannot serve as a predicate
  Frame.ifElse($.minutes, "yes", "no")
  // @ts-expect-error the denominator must be number or null
  Frame.ratio($.minutes, $.flag)
}
