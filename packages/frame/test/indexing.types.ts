import { Frame } from "@foldy/frame"
import { Context } from "effect"
import { expectTypeOf } from "vitest"

class Archive extends Context.Service<Archive, string>()("test/indexing/Archive") { }

interface Arrival {
  readonly id: number | null
  readonly route: string
  readonly day?: number | null
  readonly observedAt: Date
}

type Report<A extends object> = Frame<A, "archive-error", Archive>

export function addressingPreservesFrames(input: Report<Arrival>, scheduled: Frame<{
  readonly id: number
  readonly route: string
  readonly day: number
  readonly platform: string
}, "schedule-error">) {
  const byId = Frame.indexBy("id")
  const byRouteDay = Frame.indexBy("route", "day")
  const requestedIds: number[] = [42, 10, 42]
  const requestedPairs: ReadonlyArray<readonly [string, number]> = [["M2", 1]]
  const mutablePairs: Array<[string, number]> = [["M2", 1]]
  const positions: number[] = [2, -1, 2]
  const locateIds = byId.loc(requestedIds)
  const locatePairs = byRouteDay.loc(requestedPairs)

  expectTypeOf(input.pipe(locateIds)).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(locatePairs)).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(byRouteDay.loc(mutablePairs))).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(scheduled.pipe(locateIds, locatePairs)).toEqualTypeOf<typeof scheduled>()
  expectTypeOf(input.pipe(Frame.slice(1, 3), Frame.takeAt(positions))).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(Frame.slice(-2), Frame.takeAt([0, -1] as const))).toEqualTypeOf<Report<Arrival>>()
  expectTypeOf(input.pipe(Frame.indexBy("id").loc([]))).toEqualTypeOf<Report<Arrival>>()
}

export function addressingRejectsIncompatibleKeys(
  input: Report<Arrival>,
  unsupported: Report<{ readonly key: number | Date }>,
  mixedRows: Report<{ readonly key: number } | { readonly key: Date }>,
  emptyKey: Report<{ readonly key?: null }>,
  literalKey: Report<{ readonly route: "M1" | "M2" }>,
) {
  const byId = Frame.indexBy("id")
  const byRouteDay = Frame.indexBy("route", "day")

  // @ts-expect-error Numeric labels cannot be supplied as strings.
  input.pipe(byId.loc(["42"]))
  // @ts-expect-error Composite keys require the declared field order.
  byRouteDay.loc([[1, "M2"]])(input)
  // @ts-expect-error Each component must be a compatible label.
  input.pipe(byRouteDay.loc([["M2", 1], ["M1", "2"]]))
  // @ts-expect-error A tuple cannot replace a scalar label.
  byId.loc([[42]])
  // @ts-expect-error Null is never addressable, even for nullable columns.
  byId.loc([null])
  // @ts-expect-error Composite keys require tuples.
  byRouteDay.loc(["M2", 1])
  // @ts-expect-error A composite key cannot omit a component.
  byRouteDay.loc([["M2"]])
  // @ts-expect-error A composite key cannot contain an extra component.
  byRouteDay.loc([["M2", 1, true]])
  // @ts-expect-error An empty lookup still requires known fields.
  input.pipe(Frame.indexBy("route", "missing").loc([]))
  // @ts-expect-error An object column cannot be indexed even for an empty lookup.
  Frame.indexBy("observedAt").loc([])(input)
  // @ts-expect-error Some key values are invalid labels.
  unsupported.pipe(Frame.indexBy("key").loc([1]))
  // @ts-expect-error Every variant in a row union must support the key.
  mixedRows.pipe(Frame.indexBy("key").loc([1]))
  // @ts-expect-error The column has no addressable values.
  emptyKey.pipe(Frame.indexBy("key").loc([]))
  // @ts-expect-error The column type constrains its labels.
  literalKey.pipe(Frame.indexBy("route").loc(["M3"]))
  // @ts-expect-error An index requires at least one field.
  Frame.indexBy()
  // @ts-expect-error Positions must be numbers.
  Frame.takeAt(["1"])
}
