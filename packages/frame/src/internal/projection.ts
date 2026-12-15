import { Iterable, Stream } from "effect"
import { DataViolation, InvalidPlan } from "../errors.ts"
import { expressionNode } from "./expression.ts"
import { exposeRow } from "./output.ts"
import type { ColumnNames, Float64Projection, ScopedColumns } from "./plan.ts"
import { attempt, isIterable } from "./row-data.ts"
import { compileExpr } from "./scalar.ts"
import type { TableTransform } from "./table.ts"

/** Treat all column names, including __proto__, as own properties. */
export function writeColumn(row: object, name: PropertyKey, value: unknown): void {
  Object.defineProperty(row, name, { value, enumerable: true, writable: true, configurable: true })
}

export function compileProjection<E, Input>(
  columns: ReadonlyArray<readonly [string, E]>,
  compile: (expression: E, name: string) => (input: Input) => unknown,
) {
  const readers = columns.map(([name, expression]) => ({ name, read: compile(expression, name) }))
  return (input: Input, result: object = {}): object => {
    for (const { name, read } of readers) writeColumn(result, name, read(input))
    return result
  }
}

function compileFloat64Columns(columns: ScopedColumns, validate?: (name: string, value: unknown) => void) {
  return compileProjection(columns.entries, (expression, name) => {
    if (expression?.[expressionNode] === undefined) {
      throw new InvalidPlan({ message: `Projection column ${JSON.stringify(name)} requires a row expression` })
    }
    const read = compileExpr(expression, columns.scope)
    if (validate === undefined) return read
    return (input: object) => {
      const value = read(input)
      validate(name, value)
      return value
    }
  })
}

function finiteBinding(name: string, value: unknown): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new DataViolation({ rule: "finite-projection-binding", message: `Projection binding ${JSON.stringify(name)} must be a finite number` })
  }
}

function finiteResult(name: string, value: unknown): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new DataViolation({ rule: "finite-projection-result", message: `Projection column ${JSON.stringify(name)} did not produce a finite number` })
  }
}

const collision = (name: string) => `Projection column ${JSON.stringify(name)} already exists in the input`

export function compileFloat64Projection(projection: Float64Projection, declared: ColumnNames, exact: boolean): TableTransform {
  if (projection._tag === "Invalid") throw new InvalidPlan({ message: projection.message })
  const names = new Set(projection.columns.entries.map(([name]) => name))
  const exposed = exact ? exposeRow : (row: object) => row
  let columns: TableTransform["columns"]
  let project: (row: object) => object
  if (projection._tag === "Select") {
    const select = compileFloat64Columns(projection.columns)
    columns = () => names
    project = row => select(exposed(row))
  } else {
    for (const name of names) if (declared?.has(name)) throw new InvalidPlan({ message: collision(name) })
    const bind = compileFloat64Columns(projection.bindings, finiteBinding)
    const select = compileFloat64Columns(projection.columns, finiteResult)
    columns = input => {
      if (input === undefined) return undefined
      const extended = new Set(input)
      for (const name of names) extended.add(name)
      return extended
    }
    project = row => {
      for (const name of names) {
        if (Object.hasOwn(row, name)) throw new DataViolation({ rule: "projection-column-collision", message: collision(name) })
      }
      return select(bind(exposed(row)), { ...row })
    }
  }
  return {
    columns,
    rows: rows => isIterable(rows) ? Iterable.map(rows, project) : Stream.mapEffect(rows, row => attempt(() => project(row))),
  }
}
