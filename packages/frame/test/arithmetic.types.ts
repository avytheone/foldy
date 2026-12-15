import { Context } from "effect"
import { expectTypeOf } from "vitest"
import { Agg, Expr, type Fields, Frame } from "@foldy/frame"

class Source extends Context.Service<Source, number>()("test/arithmetic/Source") { }

export function arithmeticContract(input: Frame<{ readonly n: number | null }, "read-error", Source>) {
  const apply = Frame.withArithmetic({ mode: "exact-rational", inputs: "binary64-exact" })
  expectTypeOf(input.pipe(apply)).toEqualTypeOf<typeof input>()
  // @ts-expect-error A decimal spelling does not specify the original bits of a number.
  Frame.withArithmetic({ mode: "exact-rational", inputs: "decimal" })
  // @ts-expect-error The executor must honor the requested arithmetic mode.
  Frame.withArithmetic({ mode: "approximate", inputs: "binary64-exact" })
}

export function optionalFieldsContract($: Fields<{ x?: number; y: number; label?: string; enabled?: boolean }>) {
  expectTypeOf($.x.log()).toEqualTypeOf<Expr<number | null>>()
  expectTypeOf($.x.mul(2)).toEqualTypeOf<Expr<number | null>>()
  expectTypeOf($.y.add($.x)).toEqualTypeOf<Expr<number | null>>()
  expectTypeOf($.x.toFloat64()).toEqualTypeOf<Expr<number | undefined>>()
  expectTypeOf($.x.fillNull(0).sqrt()).toEqualTypeOf<Expr<number>>()
  expectTypeOf($.x.fillNull(null)).toEqualTypeOf<Expr<number | null>>()
  expectTypeOf($.label.eq("preview")).toEqualTypeOf<Expr<boolean | null>>()
  expectTypeOf($.enabled.and($.x.gt(0))).toEqualTypeOf<Expr<boolean | null>>()
  expectTypeOf(Agg.mean($.x)).toEqualTypeOf<Expr<number | null, "group">>()
  expectTypeOf(Agg.stdDev($.x)).toEqualTypeOf<Expr<number | null, "group">>()
  expectTypeOf(Agg.correlation($.x, $.y)).toEqualTypeOf<Expr<number | null, "group">>()
  // @ts-expect-error Missing fields are supported but undefined is not a literal.
  $.x.add(undefined)
  // @ts-expect-error Fallback literals use null for missing values.
  $.x.fillNull(undefined)
  // @ts-expect-error A possibly missing string remains a string.
  $.x.sub($.label)
  // @ts-expect-error Dispersion only accepts numeric columns.
  Agg.variance($.label)
  // @ts-expect-error A row cannot reference a group summary.
  $.x.add(Agg.stdDev($.y))
}
