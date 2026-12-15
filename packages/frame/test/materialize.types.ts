import { Context, type Effect, type Scope } from "effect"
import { expectTypeOf } from "vitest"
import { Frame, type Executor, type FrameError } from "@foldy/frame"

class Feed extends Context.Service<Feed, string>()("test/materialize/Feed") { }
interface Row { readonly id: string }

export function materializeContract(source: Frame<Row, "read-error", Feed>, snapshot: Frame.Materialized<Row>) {
  expectTypeOf(Frame.materialize(source)).toEqualTypeOf<Effect.Effect<Frame.Materialized<Row>, "read-error" | FrameError, Feed | Executor | Scope.Scope>>()
  expectTypeOf(Frame.collect(snapshot)).toEqualTypeOf<Effect.Effect<ReadonlyArray<Row>, FrameError, Executor>>()
  // @ts-expect-error A regular frame without source errors or services is still not a snapshot.
  const notCaptured: Frame.Materialized<Row> = Frame.fromRows<Row>([])
  void notCaptured
  // @ts-expect-error An unfinished group has no output rows.
  Frame.materialize(source.pipe(Frame.groupBy($ => ({ id: $.id }))))
}
