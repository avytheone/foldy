import { Context, Effect, type Scope, Stream } from "effect"
import { type FrameError, UnsupportedOperation } from "./errors.ts"
import type { QuantileSpec } from "./internal/expression.ts"
import type { MaterializedPlan, Output, Plan, SeriesPlan } from "./internal/plan.ts"
import type { Target } from "./target.ts"

/** E and R come from the plan. The layer supplies the executor's own dependencies. */
export interface ExecutorService {
  /** Check capabilities without reading data. Export permissions are checked separately. */
  readonly check: <E, R>(plan: Plan<E, R>) => Effect.Effect<void, FrameError>
  readonly execute: <E, R>(plan: Plan<E, R>, output: Output) => Effect.Effect<ReadonlyArray<object>, E | FrameError, R>
  /** Write natively without pulling the rows into application memory. */
  readonly write: <E, R>(plan: Plan<E, R>, target: Target) => Effect.Effect<void, E | FrameError, R>
  readonly stream: <E, R>(plan: Plan<E, R>) => Stream.Stream<object, E | FrameError, R>
  readonly quantile: <E, R>(plan: SeriesPlan<number | null, E, R>, spec: QuantileSpec) => Effect.Effect<number | null, E | FrameError, R>
  readonly materialize: <E, R>(plan: Plan<E, R>) => Effect.Effect<MaterializedPlan, E | FrameError, R | Scope.Scope>
}

type RequiredOperations = "check" | "execute"
type Operations = Pick<ExecutorService, RequiredOperations> & Partial<Omit<ExecutorService, RequiredOperations>>

/** Effect service for running plans. Provide `Frame.local` or a custom execution layer. */
export class Executor extends Context.Service<Executor, ExecutorService>()("@foldy/frame/Executor") {
  /** Implement supported operations. Omitted operations fail with UnsupportedOperation. */
  static make(operations: Operations): ExecutorService {
    return Executor.of({
      check: operations.check,
      execute: operations.execute,
      write: operations.write ?? (() => Effect.fail(new UnsupportedOperation({ operation: "frame.write" }))),
      stream: operations.stream ?? (() => Stream.fail(new UnsupportedOperation({ operation: "frame.stream" }))),
      quantile: operations.quantile ?? (() => Effect.fail(new UnsupportedOperation({ operation: "series.quantile" }))),
      materialize: operations.materialize ?? (() => Effect.fail(new UnsupportedOperation({ operation: "frame.materialize" }))),
    })
  }
}
