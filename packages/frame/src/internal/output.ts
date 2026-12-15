import type { DiffRow } from "../combine.ts"
import { isRational, toFloat64 } from "./rational.ts"

// Only diff nests computed records in cells. User-provided nested objects are opaque.
const nestedRecords = new WeakSet<object>()
export function rememberDiff(row: DiffRow<object, object>): DiffRow<object, object> {
  nestedRecords.add(row.key)
  if (row.before !== null) nestedRecords.add(row.before)
  if (row.after !== null) nestedRecords.add(row.after)
  return row
}

/** Expose numbers without mutating snapshot cells or invoking source getters. */
export function exposeRow(row: object): object {
  let properties: PropertyDescriptorMap | undefined
  for (const key of Reflect.ownKeys(row)) {
    const property = Object.getOwnPropertyDescriptor(row, key)
    if (property === undefined || !("value" in property)) continue
    const value: unknown = property.value
    if (value === null || typeof value !== "object") continue
    const result = isRational(value) ? toFloat64(value) : nestedRecords.has(value) ? exposeRow(value) : value
    if (result === value) continue
    properties ??= Object.getOwnPropertyDescriptors(row)
    properties[key]!.value = result
  }
  return properties === undefined ? row : Object.create(Object.getPrototypeOf(row), properties)
}

export function exposeArray(rows: ReadonlyArray<object>): ReadonlyArray<object> {
  let result: object[] | undefined
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!
    const exposed = exposeRow(row)
    if (exposed !== row) (result ??= rows.slice())[i] = exposed
  }
  return result ?? rows
}
