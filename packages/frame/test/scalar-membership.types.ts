import { Agg, Expr } from "@foldy/frame"
import { expectTypeOf } from "vitest"

export function membershipContract(
  number: Expr<number>,
  nullable: Expr<number | null>,
  code: Expr<"M2" | null>,
  id: Expr<bigint>,
  mixed: Expr<number | string | null>,
  nullOnly: Expr<null>,
  record: Expr<{ readonly id: number }>,
) {
  const group = Agg.sum(nullable)
  expectTypeOf(number.isIn([1, 2])).toEqualTypeOf<Expr<boolean>>()
  expectTypeOf(nullable.isIn([]).eq(false)).toEqualTypeOf<Expr<boolean | null>>()
  expectTypeOf(code.isIn(["M2", "T7"])).toEqualTypeOf<Expr<boolean | null>>()
  expectTypeOf(id.isIn([9007199254740993n])).toEqualTypeOf<Expr<boolean>>()
  expectTypeOf(mixed.isIn([1, "1"])).toEqualTypeOf<Expr<boolean | null>>()
  expectTypeOf(group.isIn([1])).toEqualTypeOf<Expr<boolean | null, "group">>()

  expectTypeOf(nullable.fillNull(1)).toEqualTypeOf<Expr<number>>()
  expectTypeOf(nullable.fillNull(number)).toEqualTypeOf<Expr<number>>()
  expectTypeOf(nullable.fillNull(nullable)).toEqualTypeOf<Expr<number | null>>()
  expectTypeOf(code.fillNull("T7")).toEqualTypeOf<Expr<"M2" | "T7">>()
  expectTypeOf(code.fillNull(null)).toEqualTypeOf<Expr<"M2" | null>>()
  expectTypeOf(nullOnly.fillNull(false)).toEqualTypeOf<Expr<false>>()
  expectTypeOf(Expr.literal(1).fillNull(2)).toEqualTypeOf<Expr<1>>()
  expectTypeOf(group.fillNull(Expr.literal(0))).toEqualTypeOf<Expr<number, "group">>()
  expectTypeOf(group.fillNull(group)).toEqualTypeOf<Expr<number | null, "group">>()

  // @ts-expect-error The list must stay within the numeric domain of the column.
  nullable.isIn([1, "1"])
  // @ts-expect-error number and bigint are different families.
  id.isIn([1])
  // @ts-expect-error null is not a candidate.
  nullable.isIn([null])
  // @ts-expect-error Candidates must be literals.
  nullable.isIn([number])
  // @ts-expect-error A record is not a scalar.
  record.isIn([])
  // @ts-expect-error The fallback value must stay within the numeric domain of the column.
  nullable.fillNull("1")
  // @ts-expect-error The fallback expression must stay within the numeric domain of the column.
  nullable.fillNull(mixed)
  // @ts-expect-error A number cannot replace a missing bigint.
  id.fillNull(number)
  // @ts-expect-error A row expression cannot reference an aggregate.
  nullable.fillNull(group)
  // @ts-expect-error A group expression cannot reference an individual row.
  group.fillNull(number)
}
