import { expressionNode } from "./internal/expression.ts"
import type { BinaryOperator, FieldNode, Literal, Ordered, ScalarNode, UnaryOperator } from "./internal/expression.ts"

declare const exprType: unique symbol

export type ExprPhase = "row" | "group"

type Missing = null | undefined
type Numeric = number | Missing
type Predicate = boolean | Missing
type Cell = Literal | undefined
type NullIf<A> = null extends A ? null : undefined extends A ? null : never
/** Scalar transforms turn either kind of missing input into a null cell. */
export type Mapped<A, B> = A extends Missing ? null : B
// Missing fields can be read from rows. Literal inputs still use null.
type Operand<A, P extends ExprPhase> = (A & Literal) | Expr<A, P>
type ScalarFamily<A> = A extends number ? number
  : A extends bigint ? bigint
  : A extends string ? string
  : A extends boolean ? boolean
  : never
type CompatibleScalar<A> = [A] extends [Missing] ? Exclude<Literal, null> : ScalarFamily<A>

export interface SortKey<out P extends ExprPhase = "row"> {
  readonly expression: Expr<Literal, P>
  readonly direction: "asc" | "desc"
}

class Expression<out A, out P extends ExprPhase> {
  declare readonly [exprType]: readonly [value: A, phase: P]
  readonly [expressionNode]: ScalarNode

  constructor(node: ScalarNode) {
    this[expressionNode] = node
  }

  /** Compare values without coercion. Use `isNull()` to test for a missing value. */
  eq<L extends Cell, R extends ScalarFamily<L> | Missing>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<boolean | NullIf<L | R>, P> {
    return binary("eq", this, right)
  }

  /** Test membership in a fixed list of scalar literals. A null input stays unknown. */
  isIn<L extends Cell>(this: Expr<L, P>, values: ReadonlyArray<CompatibleScalar<NoInfer<L>>>):
    Expr<boolean | NullIf<L>, P> {
    return makeExpr({
      _tag: "IsIn",
      value: this[expressionNode],
      values: Array.isArray(values) ? [...values] : values,
    })
  }

  /** Evaluate the fallback only for missing values. Keeps zero, false and empty strings. */
  fillNull<L extends Cell, const R extends CompatibleScalar<NoInfer<L>> | Missing>(
    this: Expr<L, P>, fallback: Operand<R, P>,
  ): Expr<Exclude<L, Missing> | ([Extract<L, Missing>] extends [never] ? never : R), P> {
    return binary("fillNull", this, fallback)
  }

  gt<L extends Ordered | Missing, R extends ScalarFamily<L> | Missing>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<boolean | NullIf<L | R>, P> {
    return binary("gt", this, right)
  }

  gte<L extends Ordered | Missing, R extends ScalarFamily<L> | Missing>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<boolean | NullIf<L | R>, P> {
    return binary("gte", this, right)
  }

  lt<L extends Ordered | Missing, R extends ScalarFamily<L> | Missing>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<boolean | NullIf<L | R>, P> {
    return binary("lt", this, right)
  }

  lte<L extends Ordered | Missing, R extends ScalarFamily<L> | Missing>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<boolean | NullIf<L | R>, P> {
    return binary("lte", this, right)
  }

  and<L extends Predicate, R extends Predicate>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<boolean | NullIf<L | R>, P> {
    return binary("and", this, right)
  }

  or<L extends Predicate, R extends Predicate>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<boolean | NullIf<L | R>, P> {
    return binary("or", this, right)
  }

  isNull(): Expr<boolean, P> {
    return unary("isNull", this)
  }

  isNotNull(): Expr<boolean, P> {
    return unary("isNotNull", this)
  }

  add<L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<number | NullIf<L | R>, P> {
    return binary("add", this, right)
  }

  sub<L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<number | NullIf<L | R>, P> {
    return binary("sub", this, right)
  }

  mul<L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<number | NullIf<L | R>, P> {
    return binary("mul", this, right)
  }

  /** Divide two numbers. Use `Frame.ratio` if a zero denominator should yield null. */
  div<L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>):
    Expr<number | NullIf<L | R>, P> {
    return binary("div", this, right)
  }

  /** Round an exact local value to binary64 at this step. */
  toFloat64<L extends Numeric>(this: Expr<L, P>): Expr<number | Extract<L, Missing>, P> {
    return unary("toFloat64", this)
  }

  /** Exponential, e raised to this value. */
  exp<L extends Numeric>(this: Expr<L, P>): Expr<number | NullIf<L>, P> {
    return unary("exp", this)
  }

  /** Natural logarithm. A nonpositive argument fails with DataViolation. */
  log<L extends Numeric>(this: Expr<L, P>): Expr<number | NullIf<L>, P> {
    return unary("log", this)
  }

  /** Nonnegative square root. A negative argument fails with DataViolation. */
  sqrt<L extends Numeric>(this: Expr<L, P>): Expr<number | NullIf<L>, P> {
    return unary("sqrt", this)
  }

  asString<L extends Cell>(this: Expr<L, P>): Expr<string | NullIf<L>, P> {
    return unary("asString", this)
  }

  asc(this: Expr<Literal, P>): SortKey<P> {
    return { expression: this, direction: "asc" }
  }

  desc(this: Expr<Literal, P>): SortKey<P> {
    return { expression: this, direction: "desc" }
  }
}

export type Expr<A, P extends ExprPhase = "row"> = Expression<A, P>
export type ExprValue<A> = A extends Expr<infer V, ExprPhase> ? V : A

export function makeExpr<A, P extends ExprPhase = "row">(node: ScalarNode): Expr<A, P> {
  return new Expression(node)
}

function toNode(value: Literal | Expr<unknown, ExprPhase>): ScalarNode {
  return value instanceof Expression ? value[expressionNode] : { _tag: "Literal", value }
}

export function unary<A, P extends ExprPhase>(operator: UnaryOperator, expression: Expr<unknown, P>): Expr<A, P> {
  return makeExpr({ _tag: "Unary", operator, value: expression[expressionNode] })
}

function binary<A, P extends ExprPhase>(
  operator: BinaryOperator, left: Expr<unknown, P>, right: Operand<Cell, P>,
): Expr<A, P> {
  return makeExpr({ _tag: "Binary", operator, left: left[expressionNode], right: toNode(right) })
}

/** Lift a constant into a row or group expression. */
export function literal<const A extends Literal, P extends ExprPhase = "row">(value: A): Expr<A, P> {
  return makeExpr({ _tag: "Literal", value })
}

/** Pick the first branch for true and the fallback for false or null. */
export function ifElse<P extends ExprPhase, const T, const F>(
  when: Expr<Predicate, P>,
  then: T & Operand<Cell, NoInfer<P>>,
  otherwise: F & Operand<Cell, NoInfer<P>>,
): Expr<ExprValue<T> | ExprValue<F>, P> {
  return makeExpr({
    _tag: "IfElse",
    when: when[expressionNode],
    then: toNode(then),
    otherwise: toNode(otherwise),
  })
}

/** Divide with null for a missing operand or zero denominator. */
export function ratio<P extends ExprPhase>(numerator: Expr<Numeric, P>, denominator: Operand<Numeric, NoInfer<P>>):
  Expr<number | null, P> {
  return binary("ratio", numerator, denominator)
}

type FieldName<A> = Extract<keyof A, string>
type FieldExpr<A> = Expr<A> & (NonNullable<A> extends object
  ? NonNullable<A> extends ReadonlyArray<unknown> ? unknown
  : { readonly [K in Exclude<FieldName<NonNullable<A>>, keyof Expr<unknown>>]-?:
    FieldExpr<NonNullable<A>[K] | (A & (null | undefined))> }
  : unknown)
export type Fields<A extends object> = { readonly [K in FieldName<A>]-?: FieldExpr<A[K]> }

function field(scope: symbol, key: string, parent?: FieldNode): Expr<unknown> {
  const node: FieldNode = { _tag: "Field", scope, key, parent }
  return new Proxy(makeExpr(node), {
    get(target, name, receiver) {
      if (typeof name === "string" && (name === "constructor" || !Object.hasOwn(Expression.prototype, name))) {
        return field(scope, name, node)
      }
      return Reflect.get(target, name, receiver)
    },
  })
}

export function makeFields<A extends object>(scope: symbol): Fields<A> {
  return new Proxy({}, {
    get: (_, key) => typeof key === "string" ? field(scope, key) : undefined,
  }) as Fields<A>
}
