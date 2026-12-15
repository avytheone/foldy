import { HashMap, Option } from "effect"

/** Group and window keys use the same equality. The first matching row creates a partition. */
export function accumulatePartitions<S>(
  keys: ReadonlyArray<(row: object) => unknown>, start: () => S, add: (group: S, row: object) => void,
): { add(row: object): void; finish(): HashMap.HashMap<ReadonlyArray<unknown>, S> } {
  const emptyKey: ReadonlyArray<unknown> = []
  const groups = HashMap.beginMutation(HashMap.empty<ReadonlyArray<unknown>, S>())
  return {
    add(row) {
      const key = keys.length === 0 ? emptyKey : keys.map(read => read(row))
      const existing = HashMap.get(groups, key)
      if (Option.isSome(existing)) {
        add(existing.value, row)
      } else {
        const group = start()
        HashMap.set(groups, key, group)
        add(group, row)
      }
    },
    finish: () => HashMap.endMutation(groups),
  }
}

export function partitionRows<S>(
  rows: Iterable<object>, keys: ReadonlyArray<(row: object) => unknown>,
  start: () => S, add: (group: S, row: object) => void,
): HashMap.HashMap<ReadonlyArray<unknown>, S> {
  const partitions = accumulatePartitions(keys, start, add)
  for (const row of rows) partitions.add(row)
  return partitions.finish()
}
