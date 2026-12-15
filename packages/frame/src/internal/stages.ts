import { Effect, Stream } from "effect"
import { type FrameError, InvalidPlan } from "../errors.ts"
import { compileOrder } from "./order.ts"
import type { Operation, Plan } from "./plan.ts"
import { compileProjection } from "./projection.ts"
import { bufferRows, isIterable, type RowData, type RowStage, toRowStream, attempt } from "./row-data.ts"
import { compileExpr } from "./scalar.ts"
import { compileSummary } from "./summary.ts"
import { compileWindow } from "./window.ts"

export type Step = Extract<Plan<unknown, unknown>, { readonly _tag: "Step" }>
type RowStep = Exclude<Operation, { readonly _tag: "OrderBy" | "Summarize" | "Window" }>
type RowOperation =
  | { readonly _tag: "Transform"; readonly apply: (row: object) => object | undefined }
  | { readonly _tag: "Limit"; readonly rows: number }

export function validateLimit(name: string, rows: number): void {
  if (!Number.isSafeInteger(rows) || rows < 0) {
    throw new InvalidPlan({ message: `${name} must be a non-negative safe integer` })
  }
}

function compileRowOperation(operation: RowStep, scope: symbol, exact: boolean): RowOperation {
  switch (operation._tag) {
    case "Filter": {
      const predicate = compileExpr(operation.predicate, scope, exact)
      return { _tag: "Transform", apply: row => predicate(row) === true ? row : undefined }
    }
    case "RequireValues":
      return {
        _tag: "Transform",
        apply: row => operation.fields.every(name => Object.hasOwn(row, name) && Reflect.get(row, name) != null)
          ? row : undefined,
      }
    case "Select":
    case "Derive": {
      const project = compileProjection(operation.columns, expression => compileExpr(expression, scope, exact))
      return { _tag: "Transform", apply: operation._tag === "Derive" ? row => project(row, { ...row }) : project }
    }
    case "Limit":
      validateLimit("limit", operation.rows)
      return { _tag: "Limit", rows: operation.rows }
  }
}

// Adjacent row operations run without intermediate tables.
function compileRows(operations: ReadonlyArray<RowOperation>): RowStage {
  const limits: number[] = []
  for (const operation of operations) if (operation._tag === "Limit") limits.push(operation.rows)

  function start() {
    const remaining = limits.length === 0 ? limits : limits.slice()
    let exhausted = false
    return {
      exhausted: () => exhausted,
      apply(input: object): object | undefined {
        let row = input
        let limit = 0
        for (const operation of operations) {
          if (operation._tag === "Limit") {
            const left = remaining[limit]! - 1
            remaining[limit++] = left
            if (left === 0) exhausted = true
          } else {
            const next = operation.apply(row)
            if (next === undefined) return undefined
            row = next
          }
        }
        return row
      },
    }
  }

  function* transformRows(rows: Iterable<object>) {
    const state = start()
    for (const input of rows) {
      const row = state.apply(input)
      if (row !== undefined) yield row
      if (state.exhausted()) return
    }
  }

  return rows => isIterable(rows) ? transformRows(rows) : Stream.suspend(() => {
    const state = start()
    const transformed = Stream.mapEffect(rows, row => attempt(() => state.apply(row)))
    // mapEffect emits one row at a time. Honor a stop request before discarding a filtered row.
    const limited = limits.length === 0 ? transformed : Stream.takeUntil(transformed, state.exhausted)
    return Stream.filter(limited, row => row !== undefined)
  })
}

function bufferedStage(run: (rows: Iterable<object>) => Iterable<object>): RowStage {
  function* transform(rows: Iterable<object>) { yield* run(rows) }
  return rows => isIterable(rows)
    ? transform(rows)
    : Stream.unwrap(Effect.map(bufferRows(rows), rows => toRowStream(transform(rows))))
}

export function compileStages(steps: ReadonlyArray<Step>, exact = false): RowStage {
  const stages: RowStage[] = []
  let operations: RowOperation[] = []
  let empty = false
  function flushRows() {
    if (operations.length === 0) return
    stages.push(compileRows(operations))
    operations = []
  }
  function addStage(stage: RowStage) {
    flushRows()
    stages.push(stage)
  }

  for (const { input, operation } of steps) {
    switch (operation._tag) {
      case "OrderBy": {
        const order = compileOrder(operation.keys, input.scope, exact)
        addStage(bufferedStage(rows => order(rows, row => row)))
        continue
      }
      case "Window":
        addStage(bufferedStage(compileWindow(operation, input.scope, exact)))
        continue
      case "Summarize":
        addStage(compileSummary(operation, input.scope, exact))
        continue
    }
    const compiled = compileRowOperation(operation, input.scope, exact)
    if (compiled._tag === "Limit" && compiled.rows === 0) {
      // A later global summary can produce a row even for an empty input.
      stages.length = 0
      operations = []
      empty = true
    } else {
      operations.push(compiled)
    }
  }
  flushRows()
  return function <E, R>(rows: RowData<E, R>) {
    let result: RowData<E | FrameError, R> = empty ? [] : rows
    for (const stage of stages) result = stage(result)
    return result
  }
}
