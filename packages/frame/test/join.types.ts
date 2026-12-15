import { Context, type Effect } from "effect"
import { expectTypeOf } from "vitest"
import { type Executor, Frame, type FrameError, type JoinCardinality } from "@foldy/frame"

class Journal extends Context.Service<Journal, string>()("test/join/Journal") { }
class Directory extends Context.Service<Directory, string>()("test/join/Directory") { }
declare const journalMeta: unique symbol
declare const directoryMeta: unique symbol
interface Arrival { readonly id: number; readonly route: string | null; readonly [journalMeta]: boolean }
interface Station { readonly route: string; readonly label: string; readonly [directoryMeta]: number }

export function joinContract(left: Frame<Arrival, "journal-error", Journal>, right: Frame<Station, "directory-error", Directory>) {
  const cardinality: JoinCardinality = "many-to-one"
  const outer = left.pipe(Frame.join(right, { on: ["route"], how: "left", cardinality }))
  const inner = left.pipe(Frame.join(right, { on: ["route"], how: "inner", cardinality }))
  type Errors = "journal-error" | "directory-error"
  type Services = Journal | Directory
  // The source symbol survives and the lookup symbol stays out of both join modes.
  interface OuterRow extends Arrival { readonly label: string | null }
  interface InnerRow extends Arrival { readonly label: string }
  expectTypeOf(outer).toEqualTypeOf<Frame<OuterRow, Errors, Services>>()
  expectTypeOf(Frame.join(left, right, { on: ["route"], how: "left", cardinality })).toEqualTypeOf<typeof outer>()
  expectTypeOf(inner).toEqualTypeOf<Frame<InnerRow, Errors, Services>>()
  expectTypeOf(Frame.check(outer)).toEqualTypeOf<Effect.Effect<void, FrameError, Executor>>()
  expectTypeOf(Frame.collect(inner)).toEqualTypeOf<Effect.Effect<ReadonlyArray<InnerRow>, Errors | FrameError, Services | Executor>>()

  // @ts-expect-error The key must exist on the right.
  left.pipe(Frame.join(right, { on: ["route", "id"], how: "inner", cardinality }))
  // @ts-expect-error A data-first join also requires common keys.
  Frame.join(left, right, { on: ["id"], how: "inner", cardinality })
  // @ts-expect-error The key must exist on the left.
  left.pipe(Frame.join(right, { on: ["route", "label"], how: "inner", cardinality }))
  // @ts-expect-error A join requires a nonempty key.
  Frame.join(right, { on: [], how: "inner", cardinality })
  // @ts-expect-error Cardinality must be explicit.
  Frame.join(right, { on: ["route"], how: "left" })
  const groups = right.pipe(Frame.groupBy($ => ({ route: $.route })))
  // @ts-expect-error Unfinished groups cannot serve as join inputs.
  Frame.join(groups, { on: ["route"], how: "inner", cardinality })
}
