import { Cause, Effect, Stream } from "effect"
import { DataViolation, ExecutionFailed, InvalidPlan, OutputLimitExceeded, type FrameError } from "../errors.ts"

/** Array inputs can run synchronously without a separate Effect per row. */
export type RowData<E, R> = Iterable<object> | Stream.Stream<object, E, R>
export type RowStage = <E, R>(rows: RowData<E, R>) => RowData<E | FrameError, R>

export const isIterable = <E, R>(rows: RowData<E, R>): rows is Iterable<object> => !Stream.isStream(rows)

/** Wrap only synchronous executor code. Preserve failures from the stream itself. */
export const attempt = <A>(run: () => A): Effect.Effect<A, FrameError> => Effect.try({
  try: run,
  catch: cause => cause instanceof InvalidPlan || cause instanceof DataViolation || cause instanceof OutputLimitExceeded
    ? cause
    : new ExecutionFailed({ cause }),
})

export function toRowStream<E = never, R = never>(rows: RowData<E, R>): Stream.Stream<object, E | FrameError, R> {
  if (!isIterable(rows)) return rows
  // Pull a single row so an error in the next call cannot mask a completed row.
  const open = Effect.acquireRelease(attempt(() => rows[Symbol.iterator]()), it => Effect.sync(() => { it.return?.() }))
  return Stream.unwrap(Effect.map(open, it => Stream.fromEffectRepeat(
    Effect.flatMap(attempt(() => it.next()), next => next.done ? Cause.done() : Effect.succeed(next.value)),
  )))
}

export function forEachRow<E, R>(rows: RowData<E, R>, visit: (row: object) => void): Effect.Effect<void, E | FrameError, R> {
  return isIterable(rows)
    ? attempt(() => { for (const row of rows) visit(row) })
    : Stream.runForEach(rows, row => attempt(() => visit(row)))
}

export function bufferRows<E, R>(rows: RowData<E, R>): Effect.Effect<ReadonlyArray<object>, E | FrameError, R> {
  if (!isIterable(rows)) return Stream.runCollect(rows)
  return Array.isArray(rows) ? Effect.succeed(rows) : attempt(() => Array.from(rows))
}
