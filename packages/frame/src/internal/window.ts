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

type LagRow = { readonly row: object; previous: object | undefined }
type Maxima = { values: ReadonlyArray<unknown> }
type MaxRow = { readonly row: object; readonly maxima: Maxima }

function compileColumns<Input extends { readonly row: object }>(
  operation: WindowOperation,
  scope: symbol,
  operator: WindowNode["operator"],
  resolve: (node: WindowNode) => (input: Input) => unknown,
  exact: boolean,
) {
  const project = compileProjection(operation.columns, expression => compileWindowExpr<Input>(expression, scope, node => {
    if (node.owner !== operation.owner) {
      throw new InvalidPlan({ message: "A window expression belongs to a different window" })
    }
    if (node.operator !== operator) {
      throw new InvalidPlan({ message: `Window operator ${node.operator} is not available in this frame` })
    }
    return resolve(node)
  }, exact))
  return (input: Input) => project(input, { ...input.row })
}

function compileLag(operation: WindowOperation, scope: symbol, keys: Keys, orderBy: ReadonlyArray<SortKey>, exact: boolean) {
  const order = compileOrder(orderBy, scope, exact)
  let usesLag = false
  const project = compileColumns<LagRow>(operation, scope, "lag", node => {
    usesLag = true
    const read = compileRowNode(node.value, scope, exact)
    return ({ previous }) => previous === undefined ? null : read(previous)
  }, exact)

  if (!usesLag) return function*(rows: Iterable<object>) {
    for (const row of rows) yield project({ row, previous: undefined })
  }

  return function*(rows: Iterable<object>) {
    // One object can occur at several positions, each with a different predecessor.
    const input: LagRow[] = []
    const partitions = partitionRows(rows, keys, (): LagRow[] => [], (partition, row) => {
      const occurrence: LagRow = { row, previous: undefined }
      input.push(occurrence)
      partition.push(occurrence)
    })
    for (const [, partition] of partitions) {
      let previous: object | undefined
      for (const occurrence of order(partition, entry => entry.row)) {
        occurrence.previous = previous
        previous = occurrence.row
      }
    }
    for (const occurrence of input) yield project(occurrence)
  }
}

function compileMax(operation: WindowOperation, scope: symbol, keys: Keys, exact: boolean) {
  const slots = new Map<WindowNode, number>()
  const factories: Array<() => Accumulator> = []
  const project = compileColumns<MaxRow>(operation, scope, "max", node => {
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
  return orderBy === null ? compileMax(operation, scope, keys, exact) : compileLag(operation, scope, keys, orderBy, exact)
}
