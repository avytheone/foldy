import { InvalidPlan } from "../errors.ts"
import type { SortKey } from "../expr.ts"
import type { WindowNode } from "./expression.ts"
import { compileOrder } from "./order.ts"
import { partitionRows } from "./partition.ts"
import type { WindowOperation } from "./plan.ts"
import { compileProjection } from "./projection.ts"
import { type Accumulator, compileAggregate } from "./reducers.ts"
import { compileExpr, compileRowNode, compileWindowExpr } from "./scalar.ts"

type Keys = ReadonlyArray<(row: object) => unknown>

type OrderedRow = {
  readonly row: object
  readonly partition: OrderedRow[]
  index: number
  /** One slot per directional expression. Undefined marks a cell that has not been evaluated. */
  fills?: unknown[]
}
type Maxima = { values: ReadonlyArray<unknown> }
type MaxRow = { readonly row: object; readonly maxima: Maxima }

/** Check ownership and constant arguments without evaluating a window or opening its input. */
export function validateWindowNode(node: WindowNode, owner: symbol): void {
  if (node.owner !== owner) throw new InvalidPlan({ message: "A window expression belongs to a different window" })
  if ((node.operator === "lag" || node.operator === "lead") && (!Number.isSafeInteger(node.offset) || node.offset < 1)) {
    throw new InvalidPlan({ message: `Window ${node.operator} offset must be a positive safe integer` })
  }
}

function unavailable(node: WindowNode): never {
  throw new InvalidPlan({ message: `Window operator ${node.operator} is not available in this frame` })
}

function compileColumns<Input extends { readonly row: object }>(
  operation: WindowOperation,
  scope: symbol,
  resolve: (node: WindowNode) => (input: Input) => unknown,
  exact: boolean,
) {
  const project = compileProjection(operation.columns, expression => compileWindowExpr<Input>(expression, scope, node => {
    validateWindowNode(node, operation.owner)
    return resolve(node)
  }, exact))
  return (input: Input) => project(input, { ...input.row })
}

// A branch may never ask for some positions. Walk only to the nearest known or
// already resolved cell, then memoize the gap. Each operand is read at most once.
function fill(read: (row: object) => unknown, step: 1 | -1, slot: number) {
  return ({ partition, index }: OrderedRow) => {
    let cursor = index
    let value: unknown = null
    while (cursor >= 0 && cursor < partition.length) {
      const current = partition[cursor]!
      const cached = current.fills?.[slot]
      if (cached !== undefined) {
        value = cached
        break
      }
      value = read(current.row) ?? null
      if (value !== null) {
        (current.fills ??= [])[slot] = value
        break
      }
      cursor += step
    }
    for (let i = index; i !== cursor; i += step) (partition[i]!.fills ??= [])[slot] = value
    return value
  }
}

function compileOrdered(operation: WindowOperation, scope: symbol, keys: Keys, orderBy: ReadonlyArray<SortKey>, exact: boolean) {
  const order = compileOrder(orderBy, scope, exact)
  const slots = new Map<WindowNode, number>()
  let ordered = false
  const project = compileColumns<OrderedRow>(operation, scope, node => {
    ordered = true
    if (node.operator === "max") return unavailable(node)
    if (node.operator === "rowNumber") return ({ index }) => index + 1
    const read = compileRowNode(node.value, scope, exact)
    if (node.operator === "lag" || node.operator === "lead") {
      const step = node.operator === "lag" ? -node.offset : node.offset
      return ({ partition, index }) => {
        const neighbor = partition[index + step]
        return neighbor === undefined ? null : read(neighbor.row)
      }
    }
    const slot = slots.get(node) ?? slots.size
    slots.set(node, slot)
    return fill(read, node.operator === "forwardFill" ? -1 : 1, slot)
  }, exact)

  if (!ordered) return function*(rows: Iterable<object>) {
    for (const row of rows) yield project({ row, partition: [], index: 0 })
  }

  return function*(rows: Iterable<object>) {
    // The same object can occur more than once. Keep the original occurrence
    // list separate from the sorted positions shared within each partition.
    const input: OrderedRow[] = []
    const partitions = partitionRows(rows, keys, (): OrderedRow[] => [], (partition, row) => {
      const occurrence: OrderedRow = { row, partition, index: 0 }
      input.push(occurrence)
      partition.push(occurrence)
    })
    for (const [, partition] of partitions) {
      let index = 0
      for (const occurrence of order(partition, entry => entry.row)) {
        occurrence.index = index
        partition[index++] = occurrence
      }
    }
    for (const occurrence of input) yield project(occurrence)
  }
}

function compileMax(operation: WindowOperation, scope: symbol, keys: Keys, exact: boolean) {
  const slots = new Map<WindowNode, number>()
  const factories: Array<() => Accumulator> = []
  const project = compileColumns<MaxRow>(operation, scope, node => {
    if (node.operator !== "max") return unavailable(node)
    let slot = slots.get(node)
    if (slot === undefined) {
      slot = factories.length
      factories.push(compileAggregate({ _tag: "Aggregate", operator: "max", value: node.value }, scope, exact))
      slots.set(node, slot)
    }
    return ({ maxima }) => maxima.values[slot]
  }, exact)

  const empty: Maxima = { values: [] }
  if (factories.length === 0) return function*(rows: Iterable<object>) {
    for (const row of rows) yield project({ row, maxima: empty })
  }

  return function*(rows: Iterable<object>) {
    const input: MaxRow[] = []
    const partitions = partitionRows(rows, keys, () => ({ accumulators: factories.map(create => create()), values: empty.values }),
      (partition, row) => {
        for (const accumulator of partition.accumulators) accumulator.add(row)
        input.push({ row, maxima: partition })
      })
    for (const [, partition] of partitions) partition.values = partition.accumulators.map(accumulator => accumulator.finish())
    for (const occurrence of input) yield project(occurrence)
  }
}

export function compileWindow(operation: WindowOperation, scope: symbol, exact = false): (rows: Iterable<object>) => Iterable<object> {
  const keys = operation.partitionBy.map(expression => compileExpr(expression, scope, exact))
  const { orderBy } = operation
  return orderBy === null ? compileMax(operation, scope, keys, exact) : compileOrdered(operation, scope, keys, orderBy, exact)
}
