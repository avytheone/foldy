import { Effect, Equal, HashMap, Option } from "effect"
import { DataViolation, InvalidPlan, type FrameError } from "../errors.ts"
import type { DiffRow } from "../combine.ts"
import type { ColumnNames, DiffOptions } from "./plan.ts"
import { writeColumn } from "./projection.ts"
import { forEachRow, type RowData } from "./row-data.ts"

type Key = ReadonlyArray<unknown>
type Version = "before" | "after"

interface Match {
  readonly key: Key
  before?: object
  after?: object
}

const absent = Symbol()

export function validateDiff(options: DiffOptions, before: ColumnNames, after: ColumnNames): void {
  validateColumns("key", options.key, before, after)
  validateColumns("compare", options.compare, before, after)
}

function validateColumns(list: "key" | "compare", names: unknown, before: ColumnNames, after: ColumnNames): void {
  if (!Array.isArray(names) || (list === "key" && names.length === 0)) {
    const size = list === "key" ? "a non-empty" : "a"
    throw new InvalidPlan({ message: `Frame.diff ${list} must be ${size} list of column names` })
  }
  const seen = new Set<string>()
  for (const name of names) {
    if (typeof name !== "string" || name.length === 0 || seen.has(name)) {
      throw new InvalidPlan({ message: `Frame.diff ${list} must contain unique non-empty string column names` })
    }
    seen.add(name)
    if (before !== undefined && !before.has(name)) {
      throw new InvalidPlan({ message: `Frame.diff before input does not have ${list} column ${JSON.stringify(name)}` })
    }
    if (after !== undefined && !after.has(name)) {
      throw new InvalidPlan({ message: `Frame.diff after input does not have ${list} column ${JSON.stringify(name)}` })
    }
  }
}

function readOwn(row: object, name: string): unknown {
  return Object.hasOwn(row, name) ? Reflect.get(row, name) : absent
}

function readKey(row: object, names: ReadonlyArray<string>, version: Version): Key {
  const key: Array<unknown> = []
  for (const name of names) {
    const value = readOwn(row, name)
    if (value === absent || value == null) {
      throw new DataViolation({
        rule: "missing-diff-key",
        message: `Frame.diff ${version} input requires a non-null value in own key column ${JSON.stringify(name)}`,
      })
    }
    key.push(value)
  }
  return key
}

function projectRow(row: object, names: ReadonlyArray<string>): object {
  const result = {}
  for (const name of names) {
    const value = readOwn(row, name)
    if (value !== absent) writeColumn(result, name, value)
  }
  return result
}

function projectValues(names: ReadonlyArray<string>, values: ReadonlyArray<unknown>): object {
  const result = {}
  let index = 0
  for (const name of names) {
    const value = values[index++]
    if (value !== absent) writeColumn(result, name, value)
  }
  return result
}

function* changes({ key: keys, compare }: DiffOptions, matches: Iterable<Match>): Iterable<DiffRow<object, object>> {
  // Buffer cells to avoid reading getters twice or allocating objects for unchanged rows.
  const beforeValues: Array<unknown> = []
  const afterValues: Array<unknown> = []
  for (const { key, before, after } of matches) {
    if (before === undefined) {
      yield { kind: "added", key: projectValues(keys, key), before: null, after: projectRow(after!, compare) }
    } else if (after === undefined) {
      yield { kind: "removed", key: projectValues(keys, key), before: projectRow(before, compare), after: null }
    } else {
      let changed = false
      let index = 0
      for (const name of compare) {
        const a = beforeValues[index] = readOwn(before, name)
        const b = afterValues[index] = readOwn(after, name)
        if (!changed && !Equal.equals(a, b)) changed = true
        index++
      }
      if (changed) {
        yield {
          kind: "changed", key: projectValues(keys, key),
          before: projectValues(compare, beforeValues), after: projectValues(compare, afterValues),
        }
      }
    }
  }
}

export const diffRows = <E, R>(options: DiffOptions, before: RowData<E, R>, after: RowData<E, R>):
  Effect.Effect<Iterable<DiffRow<object, object>>, E | FrameError, R> => Effect.gen(function*() {
    const matches: Array<Match> = []
    // Read keys on both sides here. A preview or limit might never pull from the generator.
    const index = HashMap.beginMutation(HashMap.empty<Key, Match>())
    const scan = (version: Version, rows: RowData<E, R>) => forEachRow(rows, row => {
      const key = readKey(row, options.key, version)
      const previous = Option.getOrUndefined(HashMap.get(index, key))
      if (previous === undefined) {
        const match: Match = { key }
        match[version] = row
        matches.push(match)
        HashMap.set(index, key, match)
      } else {
        if (previous[version] !== undefined) {
          throw new DataViolation({ rule: "duplicate-diff-key", message: `Frame.diff requires unique keys in the ${version} input` })
        }
        previous[version] = row
      }
    })
    yield* scan("before", before)
    yield* scan("after", after)
    return changes(options, matches)
  })
