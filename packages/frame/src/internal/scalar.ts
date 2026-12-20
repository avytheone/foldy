import { DataViolation, InvalidPlan } from "../errors.ts"
import type { Expr } from "../expr.ts"
import { expressionNode, type AggregateNode, type BinaryOperator, type FieldNode, type Ordered, type ScalarNode, type WindowNode } from "./expression.ts"
import { validateMembership } from "./membership.ts"
import { absExact, addExact, compareExact, divExact, type Exact, isRational, mulExact, type Rational, sqrtExact, subExact, toFloat64 } from "./rational.ts"
import { compileTime } from "./time.ts"

type Evaluate<Input> = (input: Input) => unknown
type CompileLeaf<Input> = (node: FieldNode | AggregateNode | WindowNode) => Evaluate<Input>

export function compileExpr<A>(expression: Expr<A>, scope: symbol, exact = false): (row: object) => A {
  // Nodes carry no TypeScript types. Expression builders determine result types.
  return compileRowNode(expression[expressionNode], scope, exact) as (row: object) => A
}

export function compileRowNode(node: ScalarNode, scope: symbol, exact = false): Evaluate<object> {
  return compile(node, leaf => {
    if (leaf._tag === "Aggregate") {
      throw new InvalidPlan({ message: "An aggregate cannot be used in a row expression" })
    }
    if (leaf._tag === "Window") {
      throw new InvalidPlan({ message: "A window expression cannot be used in a row expression" })
    }
    return compileField(leaf, scope)
  }, exact)
}

export function compileGroupExpr<A>(
  expression: Expr<A, "group">, register: (node: AggregateNode) => number, exact = false,
): (results: ReadonlyArray<unknown>) => A {
  return compile<ReadonlyArray<unknown>>(expression[expressionNode], leaf => {
    if (leaf._tag === "Field") {
      throw new InvalidPlan({ message: `Field ${JSON.stringify(leaf.key)} must be aggregated in a group expression` })
    }
    if (leaf._tag === "Window") {
      throw new InvalidPlan({ message: "A window expression cannot be used in a group expression" })
    }
    const slot = register(leaf)
    return results => results[slot]
  }, exact) as (results: ReadonlyArray<unknown>) => A
}

export function compileWindowExpr<Input extends { readonly row: object }>(
  expression: Expr<unknown>, scope: symbol, resolve: (node: WindowNode) => Evaluate<Input>, exact = false,
): Evaluate<Input> {
  return compile<Input>(expression[expressionNode], leaf => {
    if (leaf._tag === "Window") return resolve(leaf)
    if (leaf._tag === "Aggregate") {
      throw new InvalidPlan({ message: "An aggregate cannot be used in a window expression" })
    }
    const read = compileField(leaf, scope)
    return input => read(input.row)
  }, exact)
}

function compile<Input>(node: ScalarNode, compileLeaf: CompileLeaf<Input>, exact: boolean): Evaluate<Input> {
  switch (node._tag) {
    case "Literal":
      return () => node.value
    case "Field":
    case "Aggregate":
    case "Window":
      return compileLeaf(node)
    case "IsIn": {
      const value = compile(node.value, compileLeaf, exact)
      validateMembership(node.values)
      // Exact arithmetic already represents every binary64-representable Rational as a number.
      const candidates = new Set<unknown>(node.values)
      return input => {
        const result = value(input)
        return result == null ? null : candidates.has(result)
      }
    }
    case "Time": {
      const value = compile(node.value, compileLeaf, exact)
      const transform = compileTime(node)
      return input => transform(value(input))
    }
    case "Unary": {
      const value = compile(node.value, compileLeaf, exact)
      switch (node.operator) {
        case "isNull": return input => value(input) == null
        case "isNotNull": return input => value(input) != null
        case "trim":
        case "upper":
        case "lower": {
          const method = { trim: "trim", upper: "toUpperCase", lower: "toLowerCase" } as const
          const op = method[node.operator]
          return input => {
            const x = value(input)
            if (x == null) return null
            if (typeof x !== "string") throw new DataViolation({ rule: "non-text-operand", message: "Expected text" })
            return x[op]()
          }
        }
        case "abs": return input => {
          const x = value(input)
          if (x == null) return null
          if (!isExact(x)) throw new DataViolation({ rule: "non-numeric-operand", message: "abs requires a number" })
          return exact || isRational(x) ? absExact(x) : Math.abs(x)
        }
        case "exp":
        case "log":
        case "sqrt": {
          const op = node.operator
          return input => {
            const x = value(input)
            if (x == null) return null
            if (!isExact(x) || (typeof x === "number" && !Number.isFinite(x)) ||
              (op === "log" && compareExact(x, 0) <= 0) || (op === "sqrt" && compareExact(x, 0) < 0)) {
              throw new DataViolation({ rule: "numeric-domain", message: `Input outside the domain of ${op}` })
            }
            const result = op === "sqrt" ? sqrtExact(x) : Math[op](toFloat64(x))
            if (!Number.isFinite(result)) throw new DataViolation({ rule: "numeric-range", message: `Non-finite result of ${op}` })
            return result
          }
        }
        case "asString": return input => {
          const result = value(input)
          return result == null ? null : String(isRational(result) ? toFloat64(result) : result)
        }
        case "toFloat64": return exact ? input => {
          const result = value(input)
          return isRational(result) ? toFloat64(result) : result
        } : value
      }
    }
    case "Binary":
      return compileBinary(node.operator, compile(node.left, compileLeaf, exact), compile(node.right, compileLeaf, exact), exact)
    case "IfElse": {
      const when = compile(node.when, compileLeaf, exact)
      const then = compile(node.then, compileLeaf, exact)
      const otherwise = compile(node.otherwise, compileLeaf, exact)
      return input => when(input) === true ? then(input) : otherwise(input)
    }
  }
}

function readField(value: unknown, key: string): unknown {
  if (value == null) return value
  return Object.hasOwn(value, key) ? (value as Record<string, unknown>)[key] : undefined
}

function compileField(node: FieldNode, scope: symbol): Evaluate<object> {
  const { key, parent } = node
  if (node.scope !== scope) {
    throw new InvalidPlan({ message: `Field ${JSON.stringify(key)} belongs to a different frame` })
  }
  if (!parent) return row => readField(row, key)
  const readParent = compileField(parent, scope)
  return row => readField(readParent(row), key)
}

function nullableBinary<Input, A>(
  left: Evaluate<Input>, right: Evaluate<Input>, apply: (a: A, b: A) => unknown,
): Evaluate<Input> {
  return input => {
    const a = left(input)
    const b = right(input)
    // Builders enforce compatible operand types.
    return a == null || b == null ? null : apply(a as A, b as A)
  }
}

const ordering = {
  gt: (a: Ordered, b: Ordered) => a > b,
  gte: (a: Ordered, b: Ordered) => a >= b,
  lt: (a: Ordered, b: Ordered) => a < b,
  lte: (a: Ordered, b: Ordered) => a <= b,
}

function isExact(value: unknown): value is Exact {
  return typeof value === "number" || isRational(value)
}

function compareRationalInteger(value: Rational, integer: bigint): number {
  const scaled = integer * value.d
  return value.n < scaled ? -1 : value.n > scaled ? 1 : 0
}

/** An undefined comparison delegates primitive values to the standard comparator. */
export function compareExactNumeric(a: unknown, b: unknown): number | undefined {
  const numericA = isExact(a)
  const numericB = isExact(b)
  if (numericA && numericB) return compareExact(a, b)
  if (numericA && typeof a !== "number" && typeof b === "bigint") return compareRationalInteger(a, b)
  if (numericB && typeof b !== "number" && typeof a === "bigint") return -compareRationalInteger(b, a)
  if ((numericA && typeof a !== "number") || (numericB && typeof b !== "number")) {
    throw new DataViolation({ rule: "incompatible-scalar-types", message: "Cannot order a rational and a non-numeric value" })
  }
  return undefined
}

const arithmetic = {
  add: (a: number, b: number) => a + b,
  sub: (a: number, b: number) => a - b,
  mul: (a: number, b: number) => a * b,
  div(a: number, b: number) {
    if (b === 0) {
      throw new DataViolation({ rule: "division-by-zero", message: "Cannot divide by zero" })
    }
    return a / b
  },
  ratio: (a: number, b: number) => b === 0 ? null : a / b,
}

const exactArithmetic = {
  add: addExact,
  sub: subExact,
  mul: mulExact,
  div: divExact,
  ratio: (a: Exact, b: Exact) => b === 0 ? null : divExact(a, b),
}

function compileBinary<Input>(
  operator: BinaryOperator, left: Evaluate<Input>, right: Evaluate<Input>, exact: boolean,
): Evaluate<Input> {
  switch (operator) {
    case "fillNull":
      return input => left(input) ?? right(input)
    case "eq":
      return nullableBinary(left, right, exact
        ? (a, b) => isExact(a) && isExact(b) ? compareExact(a, b) === 0 : a === b
        : (a, b) => a === b)
    case "gt":
    case "gte":
    case "lt":
    case "lte": {
      const test = ordering[operator]
      return nullableBinary(left, right, exact ? (a: Ordered, b: Ordered) => {
        const order = compareExactNumeric(a, b)
        return order === undefined ? test(a, b) : test(order, 0)
      } : test)
    }
    case "add":
    case "sub":
    case "mul":
    case "div":
    case "ratio": {
      if (!exact) return nullableBinary(left, right, arithmetic[operator])
      const apply = exactArithmetic[operator]
      return nullableBinary(left, right, (a, b) => {
        if (!isExact(a) || !isExact(b)) {
          throw new DataViolation({ rule: "non-numeric-operand", message: "Exact arithmetic requires numeric operands" })
        }
        return apply(a, b)
      })
    }
    case "and":
      return input => {
        const a = left(input)
        const b = right(input)
        if (a === false || b === false) return false
        return a == null || b == null ? null : true
      }
    case "or":
      return input => {
        const a = left(input)
        const b = right(input)
        if (a === true || b === true) return true
        return a == null || b == null ? null : false
      }
  }
}
