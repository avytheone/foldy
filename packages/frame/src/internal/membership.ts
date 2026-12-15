import { InvalidPlan } from "../errors.ts"
import type { Literal } from "./expression.ts"

export function validateMembership(values: ReadonlyArray<Exclude<Literal, null>>): void {
  if (!Array.isArray(values)) {
    throw new InvalidPlan({ message: "Expr.isIn requires an array of non-null finite scalars" })
  }
  for (let index = 0; index < values.length; index++) {
    const value: unknown = values[index]
    if (typeof value === "string" || typeof value === "bigint" || typeof value === "boolean"
      || (typeof value === "number" && Number.isFinite(value))) continue
    throw new InvalidPlan({ message: `Expr.isIn candidate at index ${index} must be a non-null finite scalar` })
  }
}
