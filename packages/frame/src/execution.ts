import { Effect, type Scope, type Sink, Stream } from "effect"
import { dual } from "effect/Function"
import type { FrameError } from "./errors.ts"
import { Executor } from "./executor.ts"
import type { Frame } from "./index.ts"
import type { Output } from "./internal/plan.ts"
import { planKey, Query, Snapshot } from "./internal/query.ts"
import type { Target } from "./target.ts"

type Result<A, E, R> = Effect.Effect<A, E | FrameError, R | Executor>
type Rows<A, E, R> = Result<ReadonlyArray<A>, E, R>

export interface CollectOptions { readonly maxRows?: number }
export interface PreviewOptions { readonly rows: number }

/** Check the plan without opening sources or requesting decoder services. */
export function check(input: Frame<object, unknown, unknown>): Result<void, never, never> {
  return Executor.use(engine => engine.check(input[planKey])).pipe(Effect.withSpan("Frame.check"))
}

function execute<A extends object, E, R>(input: Frame<A, E, R>, output: Output): Rows<A, E, R> {
  // This is the boundary between the executor's dynamic columns and the plan's result type.
  return Executor.use(engine => engine.execute(input[planKey], output)) as Rows<A, E, R>
}

// One signature preserves A, E and R in plan.pipe(Frame.collect) for generic plans.
type CollectArgs = [self: Frame<object, unknown, unknown>, options?: CollectOptions] | [options?: CollectOptions]
type Collected<Args extends CollectArgs> = Args[0] extends Frame<infer A, infer E, infer R>
  ? Rows<A, E, R>
  : <A extends object, E, R>(self: Frame<A, E, R>) => Rows<A, E, R>

/**
 * Collect the full result. Exceeding `maxRows` fails with OutputLimitExceeded.
 * @example `Frame.collect(plan, { maxRows: 100 }).pipe(Effect.provide(Frame.local))`
 */
export function collect<Args extends CollectArgs>(...args: Args): Collected<Args>
export function collect(...args: CollectArgs) {
  const withOptions = (options?: CollectOptions) => {
    const output = { _tag: "Collect", maxRows: options?.maxRows } as const
    return <A extends object, E, R>(self: Frame<A, E, R>) =>
      execute(self, output).pipe(Effect.withSpan("Frame.collect"))
  }
  return args[0] instanceof Query ? withOptions(args[1])(args[0]) : withOptions(args[0])
}

/** Return at most the first requested rows, allowing early completion. */
export const preview: {
  (options: PreviewOptions): <A extends object, E, R>(self: Frame<A, E, R>) => Rows<A, E, R>
  <A extends object, E, R>(self: Frame<A, E, R>, options: PreviewOptions): Rows<A, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, options: PreviewOptions) =>
  execute(self, { _tag: "Preview", rows: options.rows }).pipe(Effect.withSpan("Frame.preview")))

/** Services and resources are acquired on subscription. */
export function stream<A extends object, E, R>(input: Frame<A, E, R>): Stream.Stream<A, E | FrameError, R | Executor> {
  return Stream.unwrap(Executor.useSync(engine => engine.stream(input[planKey]))).pipe(
    Stream.withSpan("Frame.stream"),
  ) as Stream.Stream<A, E | FrameError, R | Executor>
}

/** Run an Effect sink on the row stream, preserving its result, errors and service requirements. */
export const run: {
  <A extends object, B, L, E2, R2>(sink: Sink.Sink<B, A, L, E2, R2>):
    <E, R>(self: Frame<A, E, R>) => Result<B, E | E2, R | R2>
  <A extends object, E, R, B, L, E2, R2>(self: Frame<A, E, R>, sink: Sink.Sink<B, A, L, E2, R2>):
    Result<B, E | E2, R | R2>
} = dual(2, <A extends object, E, R, B, L, E2, R2>(self: Frame<A, E, R>, sink: Sink.Sink<B, A, L, E2, R2>) =>
  Stream.run(stream(self), sink).pipe(Effect.withSpan("Frame.run")))

/** Write through the executor's native target without exporting rows to the application. */
export const write: {
  (target: Target): <A extends object, E, R>(self: Frame<A, E, R>) => Result<void, E, R>
  <A extends object, E, R>(self: Frame<A, E, R>, target: Target): Result<void, E, R>
} = dual(2, <A extends object, E, R>(self: Frame<A, E, R>, target: Target) =>
  Executor.use(engine => engine.write(self[planKey], target)).pipe(Effect.withSpan("Frame.write")))

/** Read once and keep the snapshot alive in the caller's Scope. */
export const materialize = Effect.fn("Frame.materialize")(function*<A extends object, E, R>(
  input: Frame<A, E, R>,
): Effect.fn.Return<Frame.Materialized<A>, E | FrameError, R | Executor | Scope.Scope> {
  const engine = yield* Executor
  return new Snapshot<A>(yield* engine.materialize(input[planKey]))
})

/** Read once and release the snapshot when use finishes, including failure or interruption. */
export const withMaterialized: {
  <A extends object, B, E2, R2>(use: (snapshot: Frame.Materialized<A>) => Effect.Effect<B, E2, R2>):
    <E, R>(self: Frame<A, E, R>) => Result<B, E | E2, Exclude<R | R2, Scope.Scope>>
  <A extends object, E, R, B, E2, R2>(self: Frame<A, E, R>, use: (snapshot: Frame.Materialized<A>) => Effect.Effect<B, E2, R2>):
    Result<B, E | E2, Exclude<R | R2, Scope.Scope>>
} = dual(2, <A extends object, E, R, B, E2, R2>(
  self: Frame<A, E, R>, use: (snapshot: Frame.Materialized<A>) => Effect.Effect<B, E2, R2>,
) => Effect.scoped(Effect.flatMap(materialize(self), use)).pipe(Effect.withSpan("Frame.withMaterialized")))
