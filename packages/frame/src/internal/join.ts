import { Effect, HashMap, Iterable as Iterables, Option, Stream } from "effect"
import { DataViolation, InvalidPlan, type FrameError } from "../errors.ts"
import type { ColumnNames, JoinOptions } from "./plan.ts"
import { writeColumn } from "./projection.ts"
import { attempt, forEachRow, isIterable, type RowData, toRowStream } from "./row-data.ts"
import type { LocalTable } from "./table.ts"

type Key = ReadonlyArray<unknown>

export const filtersLeft = (how: JoinOptions["how"]) => how === "semi" || how === "anti"

function overlappingColumn(name: string): never {
  throw new InvalidPlan({ message: `Frame.join inputs both have column ${JSON.stringify(name)}; rename it with select before joining` })
}

function checkOverlap(keys: ReadonlySet<string>, left: Iterable<string> | undefined, right: ColumnNames): void {
  if (left === undefined || right === undefined) return
  for (const name of left) {
    if (right.has(name) && !keys.has(name)) overlappingColumn(name)
  }
}

function mergedColumns(left: ColumnNames, right: ColumnNames): ColumnNames {
  if (left === undefined || right === undefined) return undefined
  const columns = new Set(left)
  for (const name of right) columns.add(name)
  return columns
}

export function validateJoin(options: JoinOptions, left: ColumnNames, right: ColumnNames): ColumnNames {
  if (!Array.isArray(options.on) || options.on.length === 0) {
    throw new InvalidPlan({ message: "Frame.join on must be a non-empty list of key column names" })
  }
  if (options.how !== "inner" && options.how !== "left" && !filtersLeft(options.how)) {
    throw new InvalidPlan({ message: 'Frame.join how must be "inner", "left", "semi" or "anti"' })
  }
  if (options.cardinality !== "one-to-one" && options.cardinality !== "one-to-many"
    && options.cardinality !== "many-to-one" && options.cardinality !== "many-to-many") {
    throw new InvalidPlan({ message: "Frame.join cardinality must be one-to-one, one-to-many, many-to-one, or many-to-many" })
  }

  const keys = new Set<string>()
  for (const name of options.on) {
    if (typeof name !== "string" || name.length === 0 || keys.has(name)) {
      throw new InvalidPlan({ message: "Frame.join on must contain unique non-empty string column names" })
    }
    keys.add(name)
    if (left !== undefined && !left.has(name)) {
      throw new InvalidPlan({ message: `Frame.join left input does not have key column ${JSON.stringify(name)}` })
    }
    if (right !== undefined && !right.has(name)) {
      throw new InvalidPlan({ message: `Frame.join right input does not have key column ${JSON.stringify(name)}` })
    }
  }

  if (filtersLeft(options.how)) return left
  checkOverlap(keys, left, right)
  return mergedColumns(left, right)
}

function readKey(row: object, names: ReadonlyArray<string>): Key | undefined {
  let key: Array<unknown> | undefined
  for (const name of names) {
    if (!Object.hasOwn(row, name)) return undefined
    const value: unknown = Reflect.get(row, name)
    if (value == null) return undefined
    key ??= []
    key.push(value)
  }
  return key
}

function duplicateKey(cardinality: JoinOptions["cardinality"], side: "left" | "right"): never {
  throw new DataViolation({
    rule: "duplicate-join-key",
    message: `Frame.join ${cardinality} requires unique keys on the ${side} input`,
  })
}

interface LeftMatch {
  readonly row: object
  readonly matches: ReadonlyArray<object> | undefined
}

// Only complete right keys are retained. Right payloads, including columns
// named like left payloads, are irrelevant to an existence test.
function filterLeft<E, R>(
  options: JoinOptions, left: LocalTable<RowData<E, R>>, right: RowData<E, R>, leftUnique: boolean, rightUnique: boolean,
): Effect.Effect<LocalTable<RowData<E | FrameError, R>>, E | FrameError, R> {
  return Effect.gen(function*() {
    const index = HashMap.beginMutation(HashMap.empty<Key, true>())
    yield* forEachRow(right, row => {
      const key = readKey(row, options.on)
      if (key === undefined) return
      if (rightUnique && HashMap.has(index, key)) duplicateKey(options.cardinality, "right")
      HashMap.set(index, key, true)
    })
    const keys = HashMap.endMutation(index)
    const seen = leftUnique ? HashMap.beginMutation(HashMap.empty<Key, true>()) : undefined
    const keep = (row: object) => {
      const key = readKey(row, options.on)
      if (key === undefined) return options.how === "anti"
      if (seen) {
        if (HashMap.has(seen, key)) duplicateKey(options.cardinality, "left")
        HashMap.set(seen, key, true)
      }
      return HashMap.has(keys, key) === (options.how === "semi")
    }

    let rows: RowData<E | FrameError, R>
    if (leftUnique) {
      // Check even discarded rows before emitting a prefix or opening a sink.
      const selected: object[] = []
      yield* forEachRow(left.rows, row => { if (keep(row)) selected.push(row) })
      rows = selected
    } else {
      rows = isIterable(left.rows) ? Iterables.filter(left.rows, keep) : Stream.filterEffect(left.rows, row => attempt(() => keep(row)))
    }
    return { rows, get columns() { return left.columns } }
  })
}

export const joinTables = <E = never, R = never>(options: JoinOptions, left: LocalTable<RowData<E, R>>, right: LocalTable<RowData<E, R>>):
  Effect.Effect<LocalTable<RowData<E | FrameError, R>>, E | FrameError, R> => Effect.gen(function*() {
    const leftUnique = options.cardinality === "one-to-one" || options.cardinality === "one-to-many"
    const rightUnique = options.cardinality === "one-to-one" || options.cardinality === "many-to-one"
    if (filtersLeft(options.how)) return yield* filterLeft(options, left, right.rows, leftUnique, rightUnique)
    const keys = new Set(options.on)
    const leftNames = left.columns
    const rightNames = right.columns
    yield* attempt(() => checkOverlap(keys, leftNames, rightNames))

    let observedRight: Set<string> | undefined
    const index = HashMap.beginMutation(HashMap.empty<Key, Array<object>>())
    yield* forEachRow(right.rows, row => {
      if (rightNames === undefined) {
        const names = observedRight ??= new Set()
        for (const name of Object.keys(row)) names.add(name)
      }
      const key = readKey(row, options.on)
      if (key === undefined) return
      const group = HashMap.get(index, key)
      if (Option.isSome(group)) {
        if (rightUnique) duplicateKey(options.cardinality, "right")
        group.value.push(row)
      } else {
        HashMap.set(index, key, [row])
      }
    })
    const rightColumns = right.columns ?? observedRight
    yield* attempt(() => checkOverlap(keys, leftNames, rightColumns))

    let observedLeft: Set<string> | undefined
    function lookup(row: object, seen?: HashMap.HashMap<Key, true>): ReadonlyArray<object> | undefined {
      if (leftNames === undefined && (rightColumns !== undefined || seen !== undefined)) {
        const names = Object.keys(row)
        checkOverlap(keys, names, rightColumns)
        if (seen !== undefined) {
          const columns = observedLeft ??= new Set()
          for (const name of names) columns.add(name)
        }
      }
      const key = readKey(row, options.on)
      if (key === undefined) return undefined
      if (seen !== undefined) {
        if (HashMap.has(seen, key)) duplicateKey(options.cardinality, "left")
        HashMap.set(seen, key, true)
      }
      return Option.getOrUndefined(HashMap.get(index, key))
    }

    function* pairs(row: object, found: ReadonlyArray<object> | undefined) {
      if (found !== undefined) {
        for (const rightRow of found) {
          const result = { ...row }
          for (const name of Object.keys(rightRow)) {
            if (keys.has(name)) continue
            if (Object.hasOwn(row, name)) overlappingColumn(name)
            writeColumn(result, name, Reflect.get(rightRow, name))
          }
          yield result
        }
      } else if (options.how === "left") {
        if (rightColumns === undefined) {
          throw new InvalidPlan({ message: "Frame.join cannot fill unmatched right columns; provide a schema or use select on the right input" })
        }
        const result = { ...row }
        for (const name of rightColumns) {
          if (keys.has(name)) continue
          if (Object.hasOwn(row, name)) overlappingColumn(name)
          writeColumn(result, name, null)
        }
        yield result
      }
    }

    let rows: RowData<E | FrameError, R>
    if (leftUnique) {
      // Check the declared uniqueness before emitting anything, even for limit(0).
      const seen = HashMap.beginMutation(HashMap.empty<Key, true>())
      const buffered: LeftMatch[] = []
      yield* forEachRow(left.rows, row => {
        const matches = lookup(row, seen)
        if (matches !== undefined || options.how === "left") buffered.push({ row, matches })
      })
      rows = Iterables.flatMap(buffered, ({ row, matches }) => pairs(row, matches))
    } else {
      function* expand(row: object) { yield* pairs(row, lookup(row)) }
      rows = isIterable(left.rows) ? Iterables.flatMap(left.rows, expand) : Stream.flatMap(left.rows, row => toRowStream(expand(row)))
    }
    const columns = mergedColumns(left.columns ?? observedLeft, rightColumns)
    return { rows, get columns() { return columns ?? mergedColumns(left.columns, rightColumns) } }
  })
