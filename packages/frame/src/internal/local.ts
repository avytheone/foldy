import { Effect, Iterable as Iterables, type Scope, Stream } from "effect"
import { ExpiredMaterialization, InvalidPlan, OutputLimitExceeded, UnsupportedOperation, type FrameError } from "../errors.ts"
import { addressRows, isEmptyAddress } from "./address-local.ts"
import { validateAddress } from "./address.ts"
import { diffRows, validateDiff } from "./diff.ts"
import { compileDistinct, compileDropDuplicates } from "./distinct.ts"
import type { QuantileSpec } from "./expression.ts"
import { filtersLeft, joinTables, validateJoin } from "./join.ts"
import { exposeArray, exposeRow, rememberDiff } from "./output.ts"
import { pivotRows, validatePivot } from "./pivot.ts"
import type { Address, ColumnNames, MaterializedPlan, Output, Plan, SeriesPlan, StoredTable } from "./plan.ts"
import { compileFloat64Projection } from "./projection.ts"
import { toFloat64 } from "./rational.ts"
import { type Accumulator, compileExactQuantile, compileQuantile } from "./reducers.ts"
import { attempt, bufferRows, forEachRow, isIterable, type RowData, toRowStream } from "./row-data.ts"
import { compileExpr } from "./scalar.ts"
import { compileStages, type Step, validateLimit } from "./stages.ts"
import { checkConcatRow, compileColumns, concatColumns, inferColumns, type LocalTable, schemaColumns, type TableTransform } from "./table.ts"
import { compileUnpivot } from "./unpivot.ts"

interface PreparedPlan<E, R, Rows = RowData<E | FrameError, R>> {
  readonly columns: ColumnNames
  readonly streaming: boolean
  readonly read: Effect.Effect<LocalTable<Rows>, E | FrameError, R>
}

const inMemory = <E, R>(input: PreparedPlan<E, R>): input is PreparedPlan<E, R, Iterable<object>> => !input.streaming

// Schemas suffice for pivot and diff names. Joins, concat and snapshots may need names from live rows.
type ColumnRequest = "none" | "declared" | "infer"

function prepareSource<E, R>(plan: Extract<Plan<E, R>, { _tag: "Rows" | "Stream" }>, request: ColumnRequest): PreparedPlan<E, R> {
  const columns = request !== "none" && plan.schema ? schemaColumns(plan.schema) : undefined
  if (plan._tag === "Stream") {
    if (request !== "infer" || columns !== undefined) return { columns, streaming: true, read: Effect.succeed({ rows: plan.rows, columns }) }
    // With an open schema, learn names from requested records only. Avoid draining a limited stream.
    const read = Effect.sync(() => {
      let names: Set<string> | undefined
      const rows = Stream.mapEffect(plan.rows, row => attempt(() => {
        const observed = names ??= new Set()
        for (const name of Object.keys(row)) observed.add(name)
        return row
      }))
      return { rows, get columns() { return names } }
    })
    return { columns, streaming: true, read }
  }
  const read = request === "infer" && columns === undefined
    ? Effect.flatMap(plan.read, rows => attempt(() => ({ rows, columns: inferColumns(rows) })))
    : Effect.map(plan.read, rows => ({ rows, columns }))
  return { columns, streaming: false, read }
}

function prepareJoin<E, R>(
  plan: Extract<Plan<E, R>, { _tag: "Join" }>, request: ColumnRequest, exact: boolean,
): Effect.Effect<PreparedPlan<E, R>, FrameError> {
  return Effect.gen(function*() {
    const filter = filtersLeft(plan.options.how)
    const left = yield* prepare(plan.left, filter && request !== "infer" ? "declared" : "infer", exact)
    const right = yield* prepare(plan.right, filter ? "declared" : "infer", exact)
    const columns = yield* attempt(() => validateJoin(plan.options, left.columns, right.columns))
    const read = Effect.gen(function*() {
      const a = yield* left.read
      const b = yield* right.read
      return yield* joinTables(plan.options, a, b)
    })
    return { columns, streaming: left.streaming || right.streaming, read }
  })
}

function prepareConcat<E, R>(plan: Extract<Plan<E, R>, { _tag: "Concat" }>, request: ColumnRequest, exact: boolean):
  Effect.Effect<PreparedPlan<E, R>, FrameError> {
  if (plan.inputs.length === 1) return prepare(plan.inputs[0]!, request, exact)
  return Effect.gen(function*() {
    const inputs: PreparedPlan<E, R>[] = []
    const pending: Plan<E, R>[] = [plan]
    // Flatten adjacent concat nodes into one pass without recursive iterators.
    while (pending.length > 0) {
      const next = pending.pop()!
      if (next._tag !== "Concat") {
        inputs.push(yield* prepare(next, "infer", exact))
        continue
      }
      if (next.inputs.length === 0) return yield* Effect.fail(new InvalidPlan({ message: "Frame.concat requires at least one input" }))
      for (let i = next.inputs.length - 1; i >= 0; i--) pending.push(next.inputs[i]!)
    }

    const columns = yield* attempt(() => concatColumns(inputs))
    if (inputs.every(inMemory)) {
      // Decode a whole schema-backed array before emitting its first row.
      const allDeclared = inputs.every(input => input.columns !== undefined)
      const read = Effect.gen(function*() {
        const tables = yield* Effect.forEach(inputs, input => input.read)
        const names = allDeclared ? columns : yield* attempt(() => concatColumns(tables))
        return { rows: Iterables.flatMap(tables, table => table.rows), columns: names }
      })
      return { columns, streaming: false, read }
    }
    const read = Effect.sync(() => {
      let names = columns
      let active: LocalTable<RowData<E | FrameError, R>> | undefined
      function streamPart(input: PreparedPlan<E, R>) {
        return Stream.unwrap(Effect.gen(function*() {
          const table = yield* input.read
          const part = toRowStream(table.rows)
          if (input.columns !== undefined) return part
          const accept = () => {
            const next = table.columns
            if (next !== undefined && next !== names) names = concatColumns([{ columns: names }, { columns: next }])
          }
          if (table.columns === undefined && !isIterable(table.rows)) {
            // Even after early termination, the parent can see names from rows read so far.
            active = table
            const expected = names
            const checked = expected === undefined ? part : Stream.tap(part, row => attempt(() => checkConcatRow(row, expected)))
            return Stream.onEnd(checked, attempt(() => { accept(); active = undefined }))
          }
          yield* attempt(accept)
          return part
        }))
      }
      return { rows: Stream.flatMap(Stream.fromArray(inputs), streamPart), get columns() { return names ?? active?.columns } }
    })
    return { columns, streaming: true, read }
  })
}

function preparePivot<E, R>(plan: Extract<Plan<E, R>, { _tag: "Pivot" }>, exact: boolean): Effect.Effect<PreparedPlan<E, R>, FrameError> {
  return Effect.gen(function*() {
    const input = yield* prepare(plan.input, "declared", exact)
    const columns = yield* attempt(() => validatePivot(plan.options, input.columns))
    const read = Effect.flatMap(input.read, table => Effect.map(pivotRows(plan.options, table.rows), rows => ({ rows, columns })))
    return { columns, streaming: input.streaming, read }
  })
}

function prepareAddress<E, R>(plan: Extract<Plan<E, R>, Address>, request: ColumnRequest, exact: boolean):
  Effect.Effect<PreparedPlan<E, R>, FrameError> {
  return Effect.gen(function*() {
    const input = yield* prepare(plan.input, plan._tag === "Loc" && request === "none" ? "declared" : request, exact)
    const { columns, streaming } = input
    yield* attempt(() => validateAddress(plan, columns))
    if (isEmptyAddress(plan)) {
      // Run mandatory input checks without iterating rows for an empty result.
      return { columns, streaming: false, read: Effect.map(input.read, table => ({ rows: [], columns: table.columns })) }
    }
    // Strict indexing validates the full request, even with an outer limit of zero.
    const read = Effect.flatMap(input.read, table => Effect.map(addressRows(plan, table.rows), rows => ({
      rows, get columns() { return table.columns },
    })))
    return { columns, streaming, read }
  })
}

function prepareTransform<E, R>(plan: Plan<E, R>, request: ColumnRequest, exact: boolean, compile: (declared: ColumnNames) => TableTransform):
  Effect.Effect<PreparedPlan<E, R>, FrameError> {
  return Effect.flatMap(prepare(plan, request, exact), input => attempt(() => {
    const transform = compile(input.columns)
    const columns = transform.columns(input.columns)
    const read = Effect.flatMap(input.read, table => attempt(() => ({
      rows: transform.rows(table.rows),
      get columns() { return table.columns === input.columns ? columns : transform.columns(table.columns) },
    })))
    return { columns, streaming: input.streaming, read }
  }))
}

const diffColumns: ReadonlySet<string> = new Set(["kind", "key", "before", "after"])

function prepareDiff<E, R>(plan: Extract<Plan<E, R>, { _tag: "Diff" }>, exact: boolean): Effect.Effect<PreparedPlan<E, R>, FrameError> {
  return Effect.gen(function*() {
    const before = yield* prepare(plan.before, "declared", exact)
    const after = yield* prepare(plan.after, "declared", exact)
    yield* attempt(() => validateDiff(plan.options, before.columns, after.columns))
    const read = Effect.gen(function*() {
      const a = yield* before.read
      const b = yield* after.read
      const rows = yield* diffRows(plan.options, a.rows, b.rows)
      return { rows: exact ? Iterables.map(rows, rememberDiff) : rows, columns: diffColumns }
    })
    return { columns: diffColumns, streaming: before.streaming || after.streaming, read }
  })
}

function prepare<E, R>(plan: Plan<E, R>, request: ColumnRequest = "none", exact = plan.exact === true): Effect.Effect<PreparedPlan<E, R>, FrameError> {
  return Effect.gen(function*() {
    const steps: Step[] = []
    let root = plan
    while (root._tag === "Step" || root._tag === "Arithmetic") {
      if (root._tag === "Arithmetic") {
        if (root.options.mode !== "exact-rational" || root.options.inputs !== "binary64-exact") {
          return yield* Effect.fail(new InvalidPlan({ message: "Frame.withArithmetic requires exact-rational mode and binary64-exact inputs" }))
        }
        root = root.input
      } else {
        steps.push(root)
        // The plan shows groupBy separately. Execution combines it with the summary in a single pass.
        const input: Plan<E, R> = root.input
        root = root.operation._tag === "Summarize" && input._tag === "GroupBy" ? input.input : input
      }
    }
    const base = root
    if (base._tag === "GroupBy") return yield* Effect.fail(new InvalidPlan({ message: "groupBy requires summarize" }))
    steps.reverse()

    // Select and summarize declare their output names even for an empty input.
    const columnsAfter = request === "none" ? () => undefined : compileColumns(Iterables.map(steps, step => step.operation))
    const specified = columnsAfter(undefined)
    const sourceRequest = specified === undefined ? request : "none"
    let source: PreparedPlan<E, R>
    switch (base._tag) {
      case "Rows":
      case "Stream": source = yield* attempt(() => prepareSource(base, sourceRequest)); break
      case "External": return yield* Effect.fail(new UnsupportedOperation({ operation: base.source.kind }))
      case "Join": source = yield* prepareJoin(base, sourceRequest, exact); break
      case "Concat": source = yield* prepareConcat(base, sourceRequest, exact); break
      case "Slice":
      case "TakeAt":
      case "Loc": source = yield* prepareAddress(base, sourceRequest, exact); break
      case "Pivot": source = yield* preparePivot(base, exact); break
      case "Unpivot":
        source = yield* prepareTransform(base.input, sourceRequest === "infer" ? "infer" : "declared", exact,
          names => compileUnpivot(base.options, names))
        break
      case "Distinct":
        source = yield* prepareTransform(base.input, base.fields.length === 0 ? sourceRequest : "declared", exact,
          names => compileDistinct(base.fields, names))
        break
      case "DropDuplicates":
        source = yield* prepareTransform(base.input, sourceRequest === "infer" ? "infer" : "declared", exact,
          names => compileDropDuplicates(base.options, names))
        break
      case "Float64Projection": {
        const request = sourceRequest === "infer" ? "infer" : "declared"
        source = yield* prepareTransform(base.input, base.projection._tag === "Extend" ? request : "none", exact,
          names => compileFloat64Projection(base.projection, names, exact))
        break
      }
      case "Diff": source = yield* prepareDiff(base, exact); break
      case "Materialized": source = { columns: (yield* base.open).declaredColumns, streaming: false, read: base.open }; break
    }
    if (steps.length === 0) return source

    const apply = yield* attempt(() => compileStages(steps, exact))
    const columns = specified ?? columnsAfter(source.columns)
    return {
      columns,
      streaming: source.streaming,
      read: Effect.map(source.read, table => ({ rows: apply(table.rows), get columns() { return columns ?? columnsAfter(table.columns) } })),
    }
  })
}

function readArray(rows: ReadonlyArray<object>, output: Output): ReadonlyArray<object> {
  const bound = output._tag === "Preview" ? output.rows : output.maxRows
  if (bound === undefined || rows.length <= bound) return rows
  if (output._tag === "Preview") return rows.slice(0, bound)
  throw new OutputLimitExceeded({ maxRows: bound })
}

function execute<E, R>(rows: RowData<E, R>, output: Output, exact: boolean): Effect.Effect<ReadonlyArray<object>, E | FrameError, R> {
  if (output._tag === "Preview" && output.rows === 0) return Effect.succeed([])
  if (Array.isArray(rows)) return attempt(() => {
    const kept = readArray(rows, output)
    return exact ? exposeArray(kept) : kept
  })

  const selected = output._tag !== "Preview" ? rows
    : isIterable(rows) ? Iterables.take(rows, output.rows) : Stream.take(rows, output.rows)
  const maxRows = output._tag === "Collect" ? output.maxRows : undefined
  if (!exact && maxRows === undefined) return bufferRows(selected)
  const result: object[] = []
  return Effect.as(forEachRow(selected, row => {
    if (maxRows !== undefined && result.length === maxRows) throw new OutputLimitExceeded({ maxRows })
    result.push(exact ? exposeRow(row) : row)
  }), result)
}

export const checkLocal = <E, R>(plan: Plan<E, R>): Effect.Effect<void, FrameError> =>
  Effect.asVoid(prepare(plan))

export const executeLocal = Effect.fnUntraced(function*<E, R>(
  plan: Plan<E, R>, output: Output,
): Effect.fn.Return<ReadonlyArray<object>, E | FrameError, R> {
  yield* attempt(() => {
    if (output._tag === "Preview") validateLimit("rows", output.rows)
    else if (output.maxRows !== undefined) validateLimit("maxRows", output.maxRows)
  })
  const prepared = yield* prepare(plan)
  const table = yield* prepared.read
  return yield* execute(table.rows, output, plan.exact === true)
})

export const streamLocal = Effect.fnUntraced(function*<E, R>(plan: Plan<E, R>) {
  const prepared = yield* prepare(plan)
  const table = yield* prepared.read
  const rows = toRowStream(table.rows)
  return plan.exact ? Stream.mapEffect(rows, row => attempt(() => exposeRow(row))) : rows
}, Stream.unwrap)

function reduce<Input, Result>(items: Iterable<Input>, create: () => Accumulator<Input, Result>): Result {
  const state = create()
  for (const item of items) state.add(item)
  return state.finish()
}

export const quantileLocal = Effect.fnUntraced(function*<E, R>(
  plan: SeriesPlan<number | null, E, R>, spec: QuantileSpec,
): Effect.fn.Return<number | null, E | FrameError, R> {
  if (plan._tag === "Values") {
    return yield* attempt(() => reduce(plan.values, compileQuantile(spec, (n: number | null) => n)))
  }
  const exact = plan.input.exact === true
  const create = yield* attempt(() => {
    const read = compileExpr(plan.expression, plan.input.scope, exact)
    return exact ? compileExactQuantile(spec, read) : compileQuantile(spec, read)
  })
  const input = yield* prepare(plan.input)
  const table = yield* input.read
  const state = yield* attempt(create)
  yield* forEachRow(table.rows, row => state.add(row))
  return yield* attempt(() => {
    const result = state.finish()
    return result === null ? null : toFloat64(result)
  })
})

export const materializeLocal = Effect.fnUntraced(function*<E, R>(
  plan: Plan<E, R>,
): Effect.fn.Return<MaterializedPlan, E | FrameError, R | Scope.Scope> {
  const prepared = yield* prepare(plan, "infer")
  const table = yield* prepared.read
  // The snapshot owns the array. Stream.runCollect already allocates one.
  const data = table.rows
  const rows = yield* (isIterable(data) ? attempt(() => Array.from(data)) : Stream.runCollect(data))
  let stored: StoredTable | undefined = yield* attempt(() => ({
    rows, columns: table.columns ?? inferColumns(rows), declaredColumns: prepared.columns,
  }))
  yield* Effect.addFinalizer(() => Effect.sync(() => { stored = undefined }))
  const open = Effect.suspend(() => stored === undefined ? Effect.fail(new ExpiredMaterialization()) : Effect.succeed(stored))
  return { _tag: "Materialized", scope: Symbol(), columns: stored.columns, exact: plan.exact, open }
})
