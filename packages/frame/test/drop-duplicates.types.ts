import { Frame } from "@foldy/frame"
import { Context } from "effect"
import { expectTypeOf } from "vitest"

class Journal extends Context.Service<Journal, string>()("test/drop-duplicates/Journal") { }
declare const mark: unique symbol
interface Arrival {
  readonly route: string
  readonly minutes?: number | null
  readonly [mark]: boolean
}

export function dropDuplicatesContract(source: Frame<Arrival, "journal-error", Journal>) {
  const first = source.pipe(Frame.dropDuplicates({ by: ["route", "minutes"] }))
  const last = source.pipe(Frame.dropDuplicates({ by: ["minutes"], keep: "last" }))
  const singletons = Frame.dropDuplicates({ by: ["route"], keep: "none" })(source)
  expectTypeOf(first).toEqualTypeOf<typeof source>()
  expectTypeOf(last).toEqualTypeOf<typeof source>()
  expectTypeOf(singletons).toEqualTypeOf<typeof source>()

  // @ts-expect-error All key fields must exist on the input row.
  source.pipe(Frame.dropDuplicates({ by: ["route", "typo"] }))
  // @ts-expect-error The key must be nonempty.
  Frame.dropDuplicates({ by: [] })
  // @ts-expect-error Key columns require string names.
  Frame.dropDuplicates({ by: [mark] })
  // @ts-expect-error The choice of representative must be deterministic.
  Frame.dropDuplicates({ by: ["route"], keep: "any" })
}
