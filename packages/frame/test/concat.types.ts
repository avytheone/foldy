import { Context, type Effect } from "effect"
import { expectTypeOf } from "vitest"
import { Frame, type Executor, type FrameError } from "@foldy/frame"

class Morning extends Context.Service<Morning, string>()("test/concat/Morning") { }
class Evening extends Context.Service<Evening, string>()("test/concat/Evening") { }
interface Measured { readonly id: number; readonly delay: number }
interface Missing { readonly id: number; readonly delay: null }

export function concatContract(first: Frame<Measured, "morning-error", Morning>, last: Frame<Missing, "evening-error", Evening>) {
  const events = Frame.concat(first, Frame.fromRows<Measured>([]), last)
  type Row = Measured | Missing
  type Errors = "morning-error" | "evening-error"
  type Services = Morning | Evening
  expectTypeOf(events).toEqualTypeOf<Frame<Row, Errors, Services>>()
  expectTypeOf(Frame.concat(last)).toEqualTypeOf<typeof last>()
  expectTypeOf(Frame.check(events)).toEqualTypeOf<Effect.Effect<void, FrameError, Executor>>()
  expectTypeOf(Frame.collect(events)).toEqualTypeOf<Effect.Effect<ReadonlyArray<Row>, Errors | FrameError, Services | Executor>>()

  // @ts-expect-error At least one query is required.
  Frame.concat()
  const grouped = last.pipe(Frame.groupBy($ => ({ id: $.id })))
  // @ts-expect-error A pending grouping has no output rows.
  Frame.concat(first, grouped)
}
