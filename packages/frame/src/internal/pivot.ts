import { Effect } from "effect"
import { DataViolation, InvalidPlan, type FrameError } from "../errors.ts"
import { accumulatePartitions } from "./partition.ts"
import type { ColumnNames, PivotOptions } from "./plan.ts"
import { writeColumn } from "./projection.ts"
import { forEachRow, type RowData } from "./row-data.ts"

export function validatePivot(options: PivotOptions, source: ColumnNames): ReadonlySet<string> {
  const { index, columns, values, levels, fill } = options
  if (!Array.isArray(index)) throw new InvalidPlan({ message: "Frame.pivot index must be a list of column names" })
  if (!Array.isArray(levels) || levels.length === 0) {
    throw new InvalidPlan({ message: "Frame.pivot levels must be a non-empty list of column names" })
  }
  if (fill !== null && typeof fill !== "string" && typeof fill !== "number" && typeof fill !== "bigint" && typeof fill !== "boolean") {
    throw new InvalidPlan({ message: "Frame.pivot fill must be a literal" })
  }

  function validateInput(name: string, role: string): void {
    if (typeof name !== "string" || name.length === 0) {
      throw new InvalidPlan({ message: `Frame.pivot ${role} must name an input column` })
    }
    if (source !== undefined && !source.has(name)) {
      throw new InvalidPlan({ message: `Frame.pivot input does not have column ${JSON.stringify(name)} (${role})` })
    }
  }

  validateInput(columns, "columns")
  validateInput(values, "values")
  const names = new Set<string>()
  for (const name of index) {
    validateInput(name, "index")
    if (names.has(name)) throw new InvalidPlan({ message: `Frame.pivot repeats index column ${JSON.stringify(name)}` })
    names.add(name)
  }
  for (const name of levels) {
    if (typeof name !== "string" || name.length === 0) {
      throw new InvalidPlan({ message: "Frame.pivot levels must contain non-empty string column names" })
    }
    if (names.has(name)) throw new InvalidPlan({ message: `Frame.pivot repeats output column ${JSON.stringify(name)}` })
    names.add(name)
  }
  return names
}

function readColumn(row: object, name: string): unknown {
  return Object.hasOwn(row, name) ? Reflect.get(row, name) : undefined
}

export const pivotRows = <E, R>(options: PivotOptions, rows: RowData<E, R>): Effect.Effect<Iterable<object>, E | FrameError, R> =>
  Effect.gen(function*() {
    const { index, columns, values, levels, fill } = options
    const allowedLevels = new Set(levels)
    const keys = index.map(name => (row: object) => readColumn(row, name))
    const groups = accumulatePartitions(keys, () => new Map<string, unknown>(), (cells, row) => {
      const level = readColumn(row, columns)
      if (typeof level !== "string" || !allowedLevels.has(level)) {
        throw new DataViolation({
          rule: "unknown-pivot-category",
          message: typeof level === "string"
            ? `Frame.pivot category ${JSON.stringify(level)} is not listed in levels`
            : `Frame.pivot column ${JSON.stringify(columns)} must contain a string category listed in levels`,
        })
      }
      if (cells.has(level)) {
        throw new DataViolation({
          rule: "duplicate-pivot-cell",
          message: `Frame.pivot has more than one value for category ${JSON.stringify(level)} at the same index`,
        })
      }
      cells.set(level, readColumn(row, values))
    })

    function* output() {
      for (const [key, cells] of groups.finish()) {
        const row = {}
        for (let i = 0; i < index.length; i++) writeColumn(row, index[i]!, key[i])
        for (const level of levels) writeColumn(row, level, cells.has(level) ? cells.get(level) : fill)
        yield row
      }
    }
    yield* forEachRow(rows, groups.add)
    return output()
  })
