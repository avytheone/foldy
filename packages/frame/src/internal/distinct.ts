import { Effect, HashMap, Option, Stream } from "effect"
import { InvalidPlan } from "../errors.ts"
import type { ColumnNames, DropDuplicatesOptions } from "./plan.ts"
import { attempt, forEachRow, isIterable, type RowStage } from "./row-data.ts"
import { selectedNames, type TableTransform } from "./table.ts"

function startDistinct(selected?: ReadonlySet<string>): (row: object) => object | undefined {
  const seen = HashMap.beginMutation(HashMap.empty<ReadonlyMap<PropertyKey, unknown>, true>())
  let size = 0
  return row => {
    // Effect compares Maps independent of insertion order. Source rows can have custom prototypes.
    const key = new Map<PropertyKey, unknown>()
    if (selected === undefined) {
      for (const name of Reflect.ownKeys(row)) {
        if (Object.prototype.propertyIsEnumerable.call(row, name)) key.set(name, Reflect.get(row, name))
      }
    } else {
      for (const name of selected) {
        if (Object.hasOwn(row, name)) key.set(name, Reflect.get(row, name))
      }
    }
    HashMap.set(seen, key, true)
    const next = HashMap.size(seen)
    if (next === size) return undefined
    size = next
    return selected === undefined ? row : Object.fromEntries(key)
  }
}

function distinctRows(selected?: ReadonlySet<string>): RowStage {
  function* distinct(rows: Iterable<object>) {
    const apply = startDistinct(selected)
    for (const input of rows) {
      const row = apply(input)
      if (row !== undefined) yield row
    }
  }

  return rows => isIterable(rows) ? distinct(rows) : Stream.suspend(() => {
    const apply = startDistinct(selected)
    return Stream.mapEffect(rows, row => attempt(() => apply(row))).pipe(
      Stream.filter(row => row !== undefined),
    )
  })
}

export function compileDistinct(fields: ReadonlyArray<string>, declared: ColumnNames): TableTransform {
  if (fields.length === 0) return { columns: input => input, rows: distinctRows() }
  const selected = selectedNames("Frame.distinct", fields, declared)
  return { columns: () => selected, rows: distinctRows(selected) }
}

export function validateDropDuplicates(options: DropDuplicatesOptions, declared: ColumnNames): void {
  selectedNames("Frame.dropDuplicates", options.by, declared)
  if (options.keep !== "first" && options.keep !== "last" && options.keep !== "none") {
    throw new InvalidPlan({ message: 'Frame.dropDuplicates keep must be "first", "last" or "none"' })
  }
}

type ReadKey = (row: object) => unknown
const keyCell = (row: object, name: string): unknown => Object.hasOwn(row, name) ? Reflect.get(row, name) ?? null : null

function firstRows(readKey: ReadKey): RowStage {
  function start() {
    const seen = HashMap.beginMutation(HashMap.empty<unknown, true>())
    let size = 0
    return (row: object): boolean => {
      HashMap.set(seen, readKey(row), true)
      const next = HashMap.size(seen)
      if (next === size) return false
      size = next
      return true
    }
  }
  function* iterate(rows: Iterable<object>) {
    const first = start()
    for (const row of rows) if (first(row)) yield row
  }
  return rows => isIterable(rows) ? iterate(rows) : Stream.suspend(() => {
    const first = start()
    // Work one row at a time even when an adapter emits a decoded chunk.
    return Stream.mapEffect(rows, row => attempt(() => first(row) ? row : undefined)).pipe(
      Stream.filter(row => row !== undefined),
    )
  })
}

function remainingRows(readKey: ReadKey, keep: "last" | "none"): RowStage {
  function start() {
    const groups = HashMap.beginMutation(HashMap.empty<unknown, number>())
    const kept = new Map<number, object>()
    return {
      kept,
      add(row: object) {
        const key = readKey(row)
        const group = Option.getOrUndefined(HashMap.get(groups, key))
        if (group === undefined) {
          const id = HashMap.size(groups)
          HashMap.set(groups, key, id)
          kept.set(id, row)
        } else {
          // Reinsert the new representative at the end, or discard the group permanently.
          kept.delete(group)
          if (keep === "last") kept.set(group, row)
        }
      },
    }
  }
  function* iterate(rows: Iterable<object>) {
    const state = start()
    for (const row of rows) state.add(row)
    yield* state.kept.values()
  }
  return rows => isIterable(rows) ? iterate(rows) : Stream.unwrap(Effect.suspend(() => {
    const state = start()
    return Effect.map(forEachRow(rows, state.add), () => Stream.fromIterable(state.kept.values()))
  }))
}

export function compileDropDuplicates(options: DropDuplicatesOptions, declared: ColumnNames): TableTransform {
  validateDropDuplicates(options, declared)
  const { by, keep } = options
  const readKey: ReadKey = by.length === 1 ? row => keyCell(row, by[0]!) : row => by.map(name => keyCell(row, name))
  return { columns: input => input, rows: keep === "first" ? firstRows(readKey) : remainingRows(readKey, keep) }
}
