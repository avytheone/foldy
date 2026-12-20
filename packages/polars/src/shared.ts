import { Frame } from "@foldy/frame"
import type { Plan, ScalarNode } from "@foldy/frame/adapter"
import type pl from "nodejs-polars"
import type { DataType } from "nodejs-polars"

export type Step<E, R> = Extract<Plan<E, R>, { readonly _tag: "Step" }>
export type Operation = Step<never, never>["operation"]
export type Shape = {
  readonly scope: symbol
  readonly names: ReadonlySet<string>
  /** Private numeric columns of a model projection. The final result is checked for finiteness. */
  readonly bindings?: ReadonlyMap<string, string>
  /** Resolve leaves in this window's output projection only. */
  readonly windowValue?: (node: Extract<ScalarNode, { _tag: "Window" }>) => Scalar
  /** A shifted or filled operand may reach only a subset of its source rows. */
  readonly windowOperand?: boolean
  /** Rows that reach this branch of a conditional during domain validation. */
  readonly active?: MakeExpr
}
export type PhysicalType = DataType["variant"]
export type PhysicalTypes = ReadonlyMap<MakeExpr, PhysicalType>
export type MakeExpr = (types: PhysicalTypes) => pl.Expr
export type Checks = Array<(frame: pl.LazyDataFrame, types: Map<MakeExpr, PhysicalType>) => Promise<void>>
export type Scalar = { readonly make: MakeExpr; readonly row: boolean; readonly kind?: "number" | "string" | "boolean" | "null" }
export type Apply = (frame: pl.LazyDataFrame) => pl.LazyDataFrame | Promise<pl.LazyDataFrame>
export type Prepared = { readonly open: () => pl.LazyDataFrame | Promise<pl.LazyDataFrame>; readonly names: ReadonlySet<string> }

export const numberTypes: Readonly<Partial<Record<PhysicalType, true>>> = {
  Float32: true, Float64: true, Int8: true, Int16: true, Int32: true, UInt8: true, UInt16: true, UInt32: true,
}

export function checkPhysicalTypes(checks: Checks, values: readonly Scalar[]): void {
  const unknown = values.filter(value => value.kind === undefined)
  if (unknown.length === 0) return
  checks.push(async (frame, types) => {
    // Resolve types without evaluating data or coercing the expressions being compared.
    const schema: Readonly<Record<string, DataType>> =
      (await frame.select(unknown.map(({ make }, i) => make(types).alias(`value${i}`))).limit(0).collect()).schema
    unknown.forEach(({ make }, i) => types.set(make, schema[`value${i}`]!.variant))
  })
}

export function canBeNaN(value: Scalar, types: PhysicalTypes): boolean {
  if (value.kind !== undefined) return value.kind === "number"
  const physical = types.get(value.make)
  return physical === "Float32" || physical === "Float64"
}

export function invalid(message: string): never {
  throw new Frame.InvalidPlan({ message })
}

export function unsupported(operation: string): never {
  throw new Frame.UnsupportedOperation({ operation })
}

export function validateName(name: string, operation: string): void {
  if (typeof name !== "string" || name.length === 0) invalid(`${operation} requires non-empty column names`)
  // col() interprets these names as selectors; toRecords() needs ordinary JS property names.
  if (name === "*" || (name.startsWith("^") && name.endsWith("$")) || name === "__proto__"
    || name.includes("\0") || !name.isWellFormed()) {
    unsupported(`Polars column name ${JSON.stringify(name)}`)
  }
}

export function addName(names: Set<string>, name: string, operation: string): void {
  validateName(name, operation)
  if (names.has(name)) invalid(`${operation} repeats column ${JSON.stringify(name)}`)
  names.add(name)
}
