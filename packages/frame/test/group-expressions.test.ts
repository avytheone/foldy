import { expect, test } from "@effect/vitest"
import { Frame } from "@foldy/frame"
import { InvalidPlan } from "../src/errors.ts"
import { type ExprValue, makeFields } from "../src/expr.ts"
import { compileExpr, compileGroupExpr, compileRowNode } from "../src/internal/scalar.ts"

const scope = Symbol()

test("rejects aggregates inside row expressions even in unused branches", () => {
  const count = Frame.count() as unknown as Frame.Expr<number>
  const value = Frame.ifElse(Frame.literal(true), 4, count)

  expect(() => compileExpr(value, scope)).toThrow(InvalidPlan)
})

test("rejects nested aggregates inside row arguments", () => {
  const nested = Frame.sum(Frame.count().mul(2) as unknown as Frame.Expr<number>)

  expect(() => compileGroupExpr(nested, node => {
    if ("value" in node) compileRowNode(node.value, scope)
    return 0
  })).toThrow(InvalidPlan)
})

test("rejects bare row fields in grouped expressions even in unused branches", () => {
  const $ = makeFields<{ value: number }>(scope)
  const report = Frame.ifElse(Frame.count().gt(0), 4, $.value as unknown as Frame.Expr<number, "group">)

  expect(() => compileGroupExpr(report, () => 0)).toThrow(InvalidPlan)
})

test("uses the correct aggregate slots in nested expressions", () => {
  const $ = makeFields<{ value: number | null }>(scope)
  const total = Frame.sum($.value)
  const count = Frame.count()
  const report = Frame.ifElse(
    count.gt(0),
    Frame.ratio(total.mul(100), count),
    Frame.ifElse(total.isNull(), -1, total.div(0)),
  )
  const evaluate = compileGroupExpr(report, node => node.operator === "sum" ? 2 : 0)

  expect(evaluate([2, 0, 6])).toBe(300)
  expect(evaluate([2, 0, null])).toBeNull()
  expect(evaluate([0, 0, null])).toBe(-1)
})

// Compile-time checks for consumer expressions. Invalid formulas never run.
function typecheck(
  $: Frame.Fields<{ value: number; flag: boolean }>,
  group: Frame.Expr<number, "group">,
  unknownGroup: Frame.Expr<unknown, "group">,
) {
  const literal: Frame.Expr<2, "group"> = Frame.literal(2)
  group.mul(literal).toFloat64().desc() satisfies Frame.SortKey<"group">
  group.add(Frame.literal(2)) satisfies Frame.Expr<number, "group">
  Frame.ifElse(group.gt(0), Frame.literal("recorded"), 0) satisfies Frame.Expr<"recorded" | 0, "group">
  Frame.ratio(group, Frame.literal(2)) satisfies Frame.Expr<number | null, "group">
  const value: ExprValue<typeof literal> = 2
  const defaultRow = Frame.literal(1)
  Frame.min(Frame.literal("first")) satisfies Frame.Expr<"first" | null, "group">
  defaultRow satisfies Frame.Expr<1>

  // @ts-expect-error A right operand cannot promote a row expression to the group phase.
  $.value.mul(group)
  // @ts-expect-error A row field cannot be added to a group value.
  group.add($.value)
  // @ts-expect-error A literal without context defaults to the row phase.
  group.eq(defaultRow)
  // @ts-expect-error The numerator determines the phase of ratio.
  Frame.ratio(group, $.value)
  // @ts-expect-error The denominator cannot widen the phase to row | group.
  Frame.ratio($.value, group)
  // @ts-expect-error A row predicate cannot be combined with an aggregate result.
  Frame.ifElse($.flag, group, 0)
  // @ts-expect-error A group condition cannot select a row expression.
  Frame.ifElse(group.isNotNull(), 0, $.value)
  // @ts-expect-error An aggregate accepts a row expression as input.
  Frame.sum(group.mul(2))
  // @ts-expect-error The weight must also be evaluated per row before aggregation.
  Frame.weightedMean($.value, { weight: group })
  // @ts-expect-error A group predicate cannot be evaluated for a single row.
  Frame.where(() => group.isNotNull())
  // @ts-expect-error Even Frame.Expr<unknown, "group"> cannot be projected as a row field.
  Frame.select(() => ({ value: unknownGroup }))
  // @ts-expect-error A row sort cannot use a group key.
  Frame.orderBy(() => [group.asc()])
  return value
}
