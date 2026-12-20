import type { Brand } from "effect"
import { type Expr, type ExprPhase, makeExpr, type Mapped } from "./expr.ts"
import { expressionNode } from "./internal/expression.ts"

/** A Gregorian day in YYYY-MM-DD form, without a time or offset. */
export type CalendarDate = Brand.Branded<string, "@foldy/frame/CalendarDate">
/** Integer milliseconds since 1970-01-01T00:00:00Z. */
export type Instant = Brand.Branded<number, "@foldy/frame/Instant">

type Input = string | null | undefined
type Mode = "fail" | "null"
type Parsed<A, M, B> = Mapped<A, B> | (M extends "null" ? null : never)

export interface ParseOptions<M extends Mode = Mode> {
  readonly onInvalid?: M
}

export interface LocalDateOptions {
  readonly timeZone: string
}

/** Parse a complete calendar date. Invalid non-missing values fail by default. */
export function parseDate<A extends Input, P extends ExprPhase, M extends Mode = "fail">(
  value: Expr<A, P>, options: ParseOptions<M> = {},
): Expr<Parsed<A, M, CalendarDate>, P> {
  const { onInvalid = "fail" } = options
  return makeExpr({ _tag: "Time", operator: "parseDate", value: value[expressionNode], onInvalid })
}

/** Parse a timestamp with seconds, up to three fraction digits and Z or an explicit offset. */
export function parseInstant<A extends Input, P extends ExprPhase, M extends Mode = "fail">(
  value: Expr<A, P>, options: ParseOptions<M> = {},
): Expr<Parsed<A, M, Instant>, P> {
  const { onInvalid = "fail" } = options
  return makeExpr({ _tag: "Time", operator: "parseInstant", value: value[expressionNode], onInvalid })
}

/** Resolve the day containing an instant in the specified named time zone. */
export function localDate<A extends Instant | null | undefined, P extends ExprPhase>(
  value: Expr<A, P>, options: LocalDateOptions,
): Expr<Mapped<A, CalendarDate>, P> {
  return makeExpr({ _tag: "Time", operator: "localDate", value: value[expressionNode], timeZone: options?.timeZone })
}
