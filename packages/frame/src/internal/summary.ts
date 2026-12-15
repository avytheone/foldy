import { Effect, Stream } from "effect"
import type { AggregateNode } from "./expression.ts"
import { accumulatePartitions } from "./partition.ts"
import type { Operation } from "./plan.ts"
import { compileProjection, writeColumn } from "./projection.ts"
import { type Accumulator, compileAggregate } from "./reducers.ts"
import { attempt, forEachRow, isIterable, type RowStage, toRowStream } from "./row-data.ts"
import { compileExpr, compileGroupExpr } from "./scalar.ts"

type Summary = Extract<Operation, { readonly _tag: "Summarize" }>
type State = ReadonlyArray<Accumulator>
type SummaryRun = {
  readonly add: (row: object) => void
  readonly finish: () => Iterable<object>
}

function addRow(state: State, row: object): void {
  for (const accumulator of state) accumulator.add(row)
}

function summarize(create: () => SummaryRun): RowStage {
  function* summarizeRows(rows: Iterable<object>) {
    const run = create()
    for (const row of rows) run.add(row)
    yield* run.finish()
  }

  return rows => isIterable(rows) ? summarizeRows(rows) : Stream.unwrap(Effect.gen(function*() {
    const run = yield* attempt(create)
    yield* forEachRow(rows, run.add)
    return yield* attempt(() => toRowStream(run.finish()))
  }))
}

export function compileSummary(operation: Summary, scope: symbol, exact = false): RowStage {
  // Several formulas may reuse an aggregate. Evaluate it once per group.
  const slots = new Map<AggregateNode, number>()
  const factories: Array<() => Accumulator> = []
  function register(node: AggregateNode): number {
    const known = slots.get(node)
    if (known !== undefined) return known
    const index = factories.length
    factories.push(compileAggregate(node, scope, exact))
    slots.set(node, index)
    return index
  }

  const project = compileProjection(operation.columns, expression => compileGroupExpr(expression, register, exact))
  const start = (): State => factories.map(create => create())
  const finish = (state: State, keys?: object) => project(state.map(accumulator => accumulator.finish()), keys)

  if (operation.keys === null) {
    return summarize(() => {
      const state = start()
      return { add: row => addRow(state, row), finish: () => [finish(state)] }
    })
  }

  const keys = operation.keys
  const readKeys = keys.map(([, expression]) => compileExpr(expression, scope, exact))
  return summarize(() => {
    const partitions = accumulatePartitions(readKeys, start, addRow)
    return {
      add: partitions.add,
      *finish() {
        for (const [values, state] of partitions.finish()) {
          const row = {}
          for (let i = 0; i < keys.length; i++) writeColumn(row, keys[i]![0], values[i])
          yield finish(state, row)
        }
      },
    }
  })
}
