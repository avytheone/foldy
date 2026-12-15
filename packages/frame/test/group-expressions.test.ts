import { expect, test } from "@effect/vitest"
import { Columns, Rows } from "@foldy/frame"
import { Agg } from "../src/agg.ts"
import { InvalidPlan } from "../src/errors.ts"
import { Expr, type ExprValue, type Fields, makeFields, type SortKey } from "../src/expr.ts"
import { compileExpr, compileGroupExpr, compileRowNode } from "../src/internal/scalar.ts"

const scope = Symbol()

test("rejects aggregates inside row expressions even in unused branches", () => {
  const count = Agg.count() as unknown as Expr<number>
  const value = Expr.ifElse(Expr.literal(true), 4, count)

  expect(() => compileExpr(value, scope)).toThrow(InvalidPlan)
})

test("rejects nested aggregates inside row arguments", () => {
  const nested = Agg.sum(Agg.count().mul(2) as unknown as Expr<number>)

  expect(() => compileGroupExpr(nested, node => {
    if ("value" in node) compileRowNode(node.value, scope)
    return 0
  })).toThrow(InvalidPlan)
})

test("rejects bare row fields in grouped expressions even in unused branches", () => {
  const $ = makeFields<{ value: number }>(scope)
  const report = Expr.ifElse(Agg.count().gt(0), 4, $.value as unknown as Expr<number, "group">)

  expect(() => compileGroupExpr(report, () => 0)).toThrow(InvalidPlan)
})

test("uses the correct aggregate slots in nested expressions", () => {
  const $ = makeFields<{ value: number | null }>(scope)
  const total = Agg.sum($.value)
  const count = Agg.count()
  const report = Expr.ifElse(
    count.gt(0),
    Expr.ratio(total.mul(100), count),
    Expr.ifElse(total.isNull(), -1, total.div(0)),
  )
  const evaluate = compileGroupExpr(report, node => node.operator === "sum" ? 2 : 0)

  expect(evaluate([2, 0, 6])).toBe(300)
  expect(evaluate([2, 0, null])).toBeNull()
  expect(evaluate([0, 0, null])).toBe(-1)
})

// Compile-time checks for consumer expressions. Invalid formulas never run.
function typecheck(
  $: Fields<{ value: number; flag: boolean }>,
  group: Expr<number, "group">,
  unknownGroup: Expr<unknown, "group">,
) {
  const literal: Expr<2, "group"> = Expr.literal(2)
  group.mul(literal).toFloat64().desc() satisfies SortKey<"group">
  group.add(Expr.literal(2)) satisfies Expr<number, "group">
  Expr.ifElse(group.gt(0), Expr.literal("recorded"), 0) satisfies Expr<"recorded" | 0, "group">
  Expr.ratio(group, Expr.literal(2)) satisfies Expr<number | null, "group">
  const value: ExprValue<typeof literal> = 2
  const defaultRow = Expr.literal(1)
  Agg.min(Expr.literal("first")) satisfies Expr<"first" | null, "group">
  defaultRow satisfies Expr<1>

  // @ts-expect-error A right operand cannot promote a row expression to the group phase.
  $.value.mul(group)
  // @ts-expect-error A row field cannot be added to a group value.
  group.add($.value)
  // @ts-expect-error A literal without context defaults to the row phase.
  group.eq(defaultRow)
  // @ts-expect-error The numerator determines the phase of ratio.
  Expr.ratio(group, $.value)
  // @ts-expect-error The denominator cannot widen the phase to row | group.
  Expr.ratio($.value, group)
  // @ts-expect-error A row predicate cannot be combined with an aggregate result.
  Expr.ifElse($.flag, group, 0)
  // @ts-expect-error A group condition cannot select a row expression.
  Expr.ifElse(group.isNotNull(), 0, $.value)
  // @ts-expect-error An aggregate accepts a row expression as input.
  Agg.sum(group.mul(2))
  // @ts-expect-error The weight must also be evaluated per row before aggregation.
  Agg.weightedMean($.value, { weight: group })
  // @ts-expect-error A group predicate cannot be evaluated for a single row.
  Rows.where(() => group.isNotNull())
  // @ts-expect-error Even Expr<unknown, "group"> cannot be projected as a row field.
  Columns.select(() => ({ value: unknownGroup }))
  // @ts-expect-error A row sort cannot use a group key.
  Rows.orderBy(() => [group.asc()])
  return value
}
