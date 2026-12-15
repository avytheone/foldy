import { SchemaAST } from "effect"
import { InvalidPlan } from "../errors.ts"
import type { ColumnNames, Operation } from "./plan.ts"
import type { RowStage } from "./row-data.ts"

export interface LocalTable<Rows = Iterable<object>> {
  readonly rows: Rows
  readonly columns: ColumnNames
}

export interface TableTransform {
  readonly columns: (input: ColumnNames) => ColumnNames
  readonly rows: RowStage
}

export function selectedNames(operation: string, names: ReadonlyArray<string>, declared: ColumnNames): ReadonlySet<string> {
  if (!Array.isArray(names) || names.length === 0) {
    throw new InvalidPlan({ message: `${operation} requires a non-empty list of column names` })
  }
  const selected = new Set<string>()
  for (const name of names) {
    if (typeof name !== "string" || name.length === 0 || selected.has(name)) {
      throw new InvalidPlan({ message: `${operation} requires unique non-empty string column names` })
    }
    if (declared !== undefined && !declared.has(name)) {
      throw new InvalidPlan({ message: `${operation} input does not have column ${JSON.stringify(name)}` })
    }
    selected.add(name)
  }
  return selected
}

/** Execution needs every name. A plan description can show the known fields of an open schema. */
export function schemaColumns(ast: SchemaAST.AST, mode: "closed" | "known" = "closed"): ColumnNames {
  const pending = new Set<SchemaAST.AST>([SchemaAST.toType(ast)])
  let columns: Set<string> | undefined
  for (const node of pending) {
    switch (node._tag) {
      case "Objects": {
        if (mode === "closed") {
          // An empty Struct permits arbitrary properties.
          if (node.propertySignatures.length === 0 && node.indexSignatures.length === 0) return undefined
          if (node.indexSignatures.some(({ parameter }) => parameter._tag !== "Symbol")) return undefined
        }
        const names = columns ??= new Set()
        for (const { name } of node.propertySignatures) {
          if (typeof name !== "symbol") names.add(String(name))
        }
        break
      }
      case "Arrays": {
        if (mode === "closed" && node.rest.length !== 0) return undefined
        const names = columns ??= new Set()
        for (let i = 0; i < node.elements.length; i++) names.add(String(i))
        break
      }
      case "Union":
        for (const member of node.types) pending.add(member)
        break
      case "Suspend":
        pending.add(node.thunk())
        break
      case "Declaration": {
        // Effect 4 marks Schema.Class declarations with their single field struct.
        // Don't invoke the constructor descriptor or guess from arbitrary type parameters.
        const [fields] = node.typeParameters
        if (typeof node.annotations?.["~constructor"] !== "function" || node.typeParameters.length !== 1 || fields?._tag !== "Objects") {
          if (mode === "closed") return undefined
          break
        }
        pending.add(fields)
        break
      }
      case "Never":
        break
      default:
        if (mode === "closed") return undefined
    }
  }
  return columns
}

export function inferColumns(rows: ReadonlyArray<object>): ColumnNames {
  if (rows.length === 0) return undefined
  const columns = new Set<string>()
  for (const row of rows) {
    for (const name of Object.keys(row)) columns.add(name)
  }
  return columns
}

function incompatibleColumns(actual: Iterable<string>, expected: ReadonlySet<string>): never {
  throw new InvalidPlan({
    message: `Frame.concat cannot append columns ${JSON.stringify([...actual])} to ${JSON.stringify([...expected])}; align their names with select`,
  })
}

/** In a prefix, only check for extra names. Missing fields may appear later. */
export function checkConcatRow(row: object, expected: ReadonlySet<string>): void {
  for (const name in row) {
    if (!expected.has(name) && Object.hasOwn(row, name)) incompatibleColumns(Object.keys(row), expected)
  }
}

export function concatColumns(inputs: ReadonlyArray<{ readonly columns: ColumnNames }>): ColumnNames {
  let expected: ColumnNames
  for (const { columns } of inputs) {
    if (columns === undefined || columns === expected) continue
    if (expected === undefined) expected = columns
    else if (expected.size !== columns.size || !expected.isSubsetOf(columns)) incompatibleColumns(columns, expected)
  }
  return expected
}

export function compileColumns(operations: Iterable<Operation>): (source: ColumnNames) => ColumnNames {
  let exact = false
  let names: Set<string> | undefined
  for (const operation of operations) {
    switch (operation._tag) {
      case "Select":
      case "Summarize": {
        exact = true
        const output = names ??= new Set()
        output.clear()
        if (operation._tag === "Summarize" && operation.keys !== null) {
          for (const [name] of operation.keys) output.add(name)
        }
        for (const [name] of operation.columns) output.add(name)
        break
      }
      case "Derive":
      case "Window":
        for (const [name] of operation.columns) (names ??= new Set()).add(name)
        break
    }
  }
  if (names === undefined) return source => source
  const projected = names
  if (exact) return () => projected
  return source => {
    if (source === undefined) return undefined
    let extended: Set<string> | undefined
    for (const name of projected) {
      if (!source.has(name)) (extended ??= new Set(source)).add(name)
    }
    return extended ?? source
  }
}
