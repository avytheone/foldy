import { Context } from "effect"
import { expectTypeOf } from "vitest"
import { Frame } from "@foldy/frame"

class Journal extends Context.Service<Journal, string>()("test/distinct/Journal") { }
declare const mark: unique symbol
interface Arrival {
  readonly route: string
  readonly minutes?: number | null
  readonly [mark]: boolean
}

export function distinctContract(source: Frame<Arrival, "journal-error", Journal>) {
  const all = source.pipe(Frame.distinct())
  const selected = source.pipe(Frame.distinct("route", "minutes"))
  expectTypeOf(all).toEqualTypeOf<Frame<Arrival, "journal-error", Journal>>()
  expectTypeOf(selected).toEqualTypeOf<Frame<Pick<Arrival, "route" | "minutes">, "journal-error", Journal>>()

  // @ts-expect-error Projected names must exist on the input row.
  Frame.distinct("route", "typo")(source)
  // @ts-expect-error Only whole rows retain symbol properties.
  Frame.distinct(mark)
}
