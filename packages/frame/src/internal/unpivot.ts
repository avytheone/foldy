import { Stream } from "effect"
import { InvalidPlan } from "../errors.ts"
import type { ColumnNames, UnpivotOptions } from "./plan.ts"
import { writeColumn } from "./projection.ts"
import { isIterable, toRowStream } from "./row-data.ts"
import { selectedNames, type TableTransform } from "./table.ts"

export function compileUnpivot(options: UnpivotOptions, declared: ColumnNames): TableTransform {
  const { columns, namesTo, valuesTo } = options
  const selected = selectedNames("Frame.unpivot", columns, declared)
  if (typeof namesTo !== "string" || namesTo.length === 0 || typeof valuesTo !== "string" || valuesTo.length === 0) {
    throw new InvalidPlan({ message: "Frame.unpivot namesTo and valuesTo must be non-empty string column names" })
  }
  if (namesTo === valuesTo) throw new InvalidPlan({ message: "Frame.unpivot namesTo and valuesTo must be different" })

  const replacesNamesTo = selected.has(namesTo)
  const replacesValuesTo = selected.has(valuesTo)
  const enumerable = Object.prototype.propertyIsEnumerable
  function collision(name: string): never {
    throw new InvalidPlan({ message: `Frame.unpivot output column ${JSON.stringify(name)} would overwrite a retained input column` })
  }
  if (!replacesNamesTo && declared?.has(namesTo)) collision(namesTo)
  if (!replacesValuesTo && declared?.has(valuesTo)) collision(valuesTo)

  function* expand(row: object) {
    if (!replacesNamesTo && enumerable.call(row, namesTo)) collision(namesTo)
    if (!replacesValuesTo && enumerable.call(row, valuesTo)) collision(valuesTo)
    const retained = {}
    for (const key of Reflect.ownKeys(row)) {
      if ((typeof key === "string" && selected.has(key)) || !enumerable.call(row, key)) continue
      writeColumn(retained, key, Reflect.get(row, key))
    }
    for (let i = 0; i < columns.length; i++) {
      const name = columns[i]!
      const result = i + 1 === columns.length ? retained : { ...retained }
      writeColumn(result, namesTo, name)
      writeColumn(result, valuesTo, Object.hasOwn(row, name) ? Reflect.get(row, name) : undefined)
      yield result
    }
  }

  function* unpivot(rows: Iterable<object>) {
    for (const row of rows) yield* expand(row)
  }

  return {
    columns(input: ColumnNames) {
      if (input === undefined) return undefined
      const result = new Set<string>()
      for (const name of input) if (!selected.has(name)) result.add(name)
      return result.add(namesTo).add(valuesTo)
    },
    rows: rows => isIterable(rows) ? unpivot(rows) : Stream.flatMap(rows, row => toRowStream(expand(row))),
  }
}
