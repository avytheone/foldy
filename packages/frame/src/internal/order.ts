import { Iterable as Iterables } from "effect"
import { DataViolation, InvalidPlan } from "../errors.ts"
import type { SortKey } from "../expr.ts"
import type { Literal } from "./expression.ts"
import { compareExactNumeric, compileExpr } from "./scalar.ts"

function sortable(value: Literal): Literal {
  if (Number.isNaN(value)) {
    throw new DataViolation({ rule: "unordered-sort-key", message: "NaN cannot be used as a sort key" })
  }
  return value
}

function comparePrimitives(a: NonNullable<Literal>, b: NonNullable<Literal>): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function compileOrder(keys: ReadonlyArray<SortKey>, scope: symbol, exact = false) {
  if (keys.length === 0) throw new InvalidPlan({ message: "orderBy requires at least one sort key" })
  const columns = keys.map(({ expression, direction }) => ({
    read: compileExpr(expression, scope, exact), direction: direction === "asc" ? 1 : -1,
  }))
  const compareValues = exact
    ? (a: NonNullable<Literal>, b: NonNullable<Literal>) => compareExactNumeric(a, b) ?? comparePrimitives(a, b)
    : comparePrimitives

  type Ranked = { readonly values: ReadonlyArray<Literal> }
  function compare(a: Ranked, b: Ranked): number {
    for (let i = 0; i < columns.length; i++) {
      const left = a.values[i], right = b.values[i]
      if (left == null && right == null) continue
      if (left == null) return 1
      if (right == null) return -1
      const order = compareValues(left, right)
      if (order !== 0) return order * columns[i]!.direction
    }
    return 0
  }

  return function order<T>(items: Iterable<T>, rowOf: (item: T) => object): Iterable<T> {
    const ranked = Array.from(items, item => {
      const row = rowOf(item)
      return { item, values: columns.map(column => sortable(column.read(row))) }
    })
    ranked.sort(compare)
    return Iterables.map(ranked, entry => entry.item)
  }
}
