import { type Expr, type ExprPhase, type Mapped, unary } from "./expr.ts"

/** Absolute value. In exact arithmetic the fraction stays exact. */
export function abs<A extends number | null | undefined, P extends ExprPhase>(value: Expr<A, P>): Expr<Mapped<A, number>, P> {
  return unary("abs", value)
}
