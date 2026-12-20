import { type Expr, type ExprPhase, type Mapped, unary } from "./expr.ts"

type Input = string | null | undefined

/** Strip ECMAScript whitespace at both ends. A blank becomes the empty string. */
export function trim<A extends Input, P extends ExprPhase>(value: Expr<A, P>): Expr<Mapped<A, string>, P> {
  return unary("trim", value)
}

/** Apply locale-independent Unicode uppercase conversion. */
export function upper<A extends Input, P extends ExprPhase>(value: Expr<A, P>): Expr<Mapped<A, string>, P> {
  return unary("upper", value)
}

/** Apply locale-independent Unicode lowercase conversion. */
export function lower<A extends Input, P extends ExprPhase>(value: Expr<A, P>): Expr<Mapped<A, string>, P> {
  return unary("lower", value)
}
