import { Effect } from "effect"
import {
  DataViolation, ExecutionFailed, Executor, ExportDenied, InvalidPlan, OutputLimitExceeded, UnsupportedOperation,
} from "@foldy/frame"
import type { Output, Plan } from "@foldy/frame/adapter"
import type { FileWriterService } from "@foldy/io"
import type { DataType } from "nodejs-polars"
import { compile } from "./compiler.ts"

function queryFailure(cause: unknown) {
  return cause instanceof DataViolation || cause instanceof InvalidPlan || cause instanceof UnsupportedOperation
    ? cause : new ExecutionFailed({ cause })
}

function hasSignedInt64(type: DataType | undefined): boolean {
  switch (type?.variant) {
    case "Int64": return true
    case "List":
    case "FixedSizeList":
      return hasSignedInt64((type as DataType.List | DataType.FixedSizeList).inner[0])
    case "Struct":
      return (type as DataType.Struct).inner.some(field => hasSignedInt64(field.dtype))
    default: return false
  }
}

function prepared<E, R>(plan: Plan<E, R>) {
  return Effect.try({
    try: () => compile(plan),
    catch: queryFailure,
  })
}

const execute = Effect.fnUntraced(function*<E, R>(plan: Plan<E, R>, output: Output) {
  const bound = output._tag === "Preview" ? output.rows : output.maxRows
  if (bound !== undefined && (!Number.isSafeInteger(bound) || bound < 0)) {
    return yield* new InvalidPlan({ message: "Output limit must be a non-negative safe integer" })
  }
  const open = yield* prepared(plan)
  // Skip the final query if interrupted while waiting for preparation.
  const query = yield* Effect.tryPromise({ try: open, catch: queryFailure })
  // Read one extra row to distinguish an exact fit from overflow in collect.
  const n = bound === undefined ? undefined : bound + (output._tag === "Collect" ? 1 : 0)
  const data = yield* Effect.tryPromise({
    try: () => (n !== undefined && n <= 0xffffffff ? query.limit(n) : query).collect(),
    catch: queryFailure,
  })
  if (output._tag === "Collect" && bound !== undefined && data.height > bound) {
    return yield* new OutputLimitExceeded({ maxRows: bound })
  }
  return yield* Effect.try({
    try: () => {
      // toRecords rounds signed Int64 to a JS number, including in nested values.
      const column = data.dtypes.findIndex(hasSignedInt64)
      if (column !== -1) {
        throw new UnsupportedOperation({
          operation: `Polars JavaScript output for column ${JSON.stringify(data.columns[column])} containing signed Int64`,
        })
      }
      return data.toRecords()
    },
    catch: queryFailure,
  })
})

/** The layer captures all of the engine's dependencies during construction. */
export function make(writer?: FileWriterService) {
  return Executor.make({
    check: plan => Effect.asVoid(prepared(plan)),
    execute,
    write: (plan, target) => {
      if (!writer) return Effect.fail(new ExportDenied({ message: "Polars is configured for read-only access" }))
      if (target.kind !== "file" || target.format !== "parquet") {
        return Effect.fail(new UnsupportedOperation({ operation: `write.${target.kind}.${target.format}` }))
      }
      return Effect.gen(function*() {
        const open = yield* prepared(plan)
        yield* writer.publish(target, file => Effect.gen(function*() {
          const query = yield* Effect.tryPromise({ try: open, catch: queryFailure })
          // Keep the staging directory alive until the native sinkParquet call finishes.
          yield* Effect.uninterruptible(Effect.tryPromise({
            try: () => query.sinkParquet(file.path).collect(),
            catch: queryFailure,
          }))
        })).pipe(Effect.catchTag("WriteError", cause => Effect.fail(new ExecutionFailed({ cause }))))
      })
    },
  })
}
