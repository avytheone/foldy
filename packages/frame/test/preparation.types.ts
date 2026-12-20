import { Frame, Num, Text, Time } from "@foldy/frame"
import { expectTypeOf } from "vitest"

interface Input {
  sku: string | null
  optional?: string
  at: string
  delta?: number | null
  fee: number
  flag: boolean
  wide: bigint
  meta: { trim: string; abs: number; str: string; dt: string }
}

export function preparation($: Frame.Fields<Input>, mode: "fail" | "null") {
  expectTypeOf(Text.trim($.sku)).toEqualTypeOf<Frame.Expr<string | null>>()
  expectTypeOf(Text.lower($.optional)).toEqualTypeOf<Frame.Expr<string | null>>()
  expectTypeOf(Text.upper($.meta.trim)).toEqualTypeOf<Frame.Expr<string>>()
  expectTypeOf(Text.trim($.meta.str)).toEqualTypeOf<Frame.Expr<string>>()
  expectTypeOf(Num.abs($.meta.abs)).toEqualTypeOf<Frame.Expr<number>>()
  expectTypeOf(Num.abs($.delta)).toEqualTypeOf<Frame.Expr<number | null>>()
  expectTypeOf(Num.abs($.fee)).toEqualTypeOf<Frame.Expr<number>>()
  expectTypeOf(Num.abs(Frame.literal(null))).toEqualTypeOf<Frame.Expr<null>>()
  expectTypeOf(Time.parseDate($.meta.dt)).toEqualTypeOf<Frame.Expr<Time.CalendarDate>>()
  expectTypeOf(Time.parseDate($.optional)).toEqualTypeOf<Frame.Expr<Time.CalendarDate | null>>()
  expectTypeOf(Time.parseDate($.at, { onInvalid: mode })).toEqualTypeOf<Frame.Expr<Time.CalendarDate | null>>()
  const strict = Time.parseInstant($.at)
  expectTypeOf(strict).toEqualTypeOf<Frame.Expr<Time.Instant>>()
  expectTypeOf(Time.localDate(strict, { timeZone: "UTC" })).toEqualTypeOf<Frame.Expr<Time.CalendarDate>>()
  expectTypeOf(Time.parseInstant($.at, { onInvalid: "fail" })).toEqualTypeOf<typeof strict>()
  expectTypeOf(Time.parseInstant($.at, { onInvalid: "null" })).toEqualTypeOf<Frame.Expr<Time.Instant | null>>()
  expectTypeOf(Time.parseInstant($.optional)).toEqualTypeOf<Frame.Expr<Time.Instant | null>>()
  expectTypeOf(Text.upper(Frame.min($.sku))).toEqualTypeOf<Frame.Expr<string | null, "group">>()
  expectTypeOf(Num.abs(Frame.sum($.delta))).toEqualTypeOf<Frame.Expr<number | null, "group">>()
  const first = Time.parseInstant(Frame.min($.at))
  expectTypeOf(first).toEqualTypeOf<Frame.Expr<Time.Instant | null, "group">>()
  expectTypeOf(Time.localDate(first, { timeZone: "UTC" })).toEqualTypeOf<Frame.Expr<Time.CalendarDate | null, "group">>()

  // @ts-expect-error Text operations require a string expression.
  Text.trim($.flag)
  // @ts-expect-error Numbers are not implicitly formatted.
  Text.upper($.fee)
  // @ts-expect-error An object is not a string.
  Text.lower($.meta)
  // @ts-expect-error abs does not parse a string.
  Num.abs($.sku)
  // @ts-expect-error The numeric family does not narrow bigint to number.
  Num.abs($.wide)
  // @ts-expect-error A number does not specify a timestamp unit.
  Time.localDate($.fee, { timeZone: "UTC" })
  // @ts-expect-error A day has no instant.
  Time.localDate(Time.parseDate($.at), { timeZone: "UTC" })
  // @ts-expect-error Parsing requires text.
  Time.parseInstant($.fee)
  // @ts-expect-error No implicit system time zone.
  Time.localDate(strict)
  // @ts-expect-error Only strict failure or null are supported.
  Time.parseDate($.sku, { onInvalid: "skip" })
  // @ts-expect-error A group result cannot be projected as a row.
  Frame.select(() => ({ value: Num.abs(Frame.sum($.fee)) }))
  // @ts-expect-error A row expression still needs an aggregate in a summary.
  Frame.summarize(() => ({ sku: Text.trim($.sku) }))
  // @ts-expect-error An instant derived from an aggregate cannot be used per row.
  Frame.where(() => Time.localDate(first, { timeZone: "UTC" }).isNull())
}
