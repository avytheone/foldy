import { expect, layer } from "@effect/vitest"
import { Context, Effect, type Schema } from "effect"
import { expectTypeOf } from "vitest"
import { Frame } from "@foldy/frame"

const readings = [
  { route: "A", minutes: 2 },
  { route: "B", minutes: 0 },
  { route: "A", minutes: 1 },
]

type Reading = (typeof readings)[number]

layer(Frame.local)("Building windows", it => {
  it.effect("mutating returned keys or columns does not change the query", () => Effect.gen(function*() {
    let reads = 0
    const source = Frame.fromRows(readings.map(({ route, minutes }) => ({ route, get minutes() { reads++; return minutes } })))
    const partitions: Array<Frame.Expr<string>> = []
    const sort: { expression: Frame.Expr<number>; direction: "asc" | "desc" } = { expression: Frame.literal(0), direction: "asc" }
    const keys: [Frame.SortKey] = [sort]
    const columns = { previous: Frame.literal<number | null>(null) }
    const report = source.pipe(Frame.window({
      partitionBy: $ => { partitions.push($.route); return partitions },
      orderBy: $ => { sort.expression = $.minutes; return keys },
      derive: ($, w) => { columns.previous = w.lag($.minutes); return columns },
    }))
    const read = Frame.collect(report)

    partitions.length = 0
    keys[0] = { expression: Frame.literal(0), direction: "asc" }
    sort.direction = "desc"
    columns.previous = Frame.literal(100)
    yield* Frame.check(report)
    expect(reads).toBe(0)
    expect((yield* read).map(({ previous }) => previous)).toEqual([1, null, null])
  }))

  it.effect("two branches of one window cannot share prebuilt window expressions", () => Effect.gen(function*() {
    const source = Frame.fromRows(readings)
    let borrowed: Frame.Expr<number | null> | undefined
    const addPrevious = Frame.window<Reading, { previous: Frame.Expr<number | null> }>({
      partitionBy: $ => [$.route],
      orderBy: $ => [$.minutes.asc()],
      derive: ($, w) => {
        const current = w.lag($.minutes)
        const previous = Frame.ifElse(Frame.literal(true), current, borrowed ?? current)
        borrowed = current
        return { previous }
      },
    })
    const first = source.pipe(addPrevious)
    const crossed = source.pipe(addPrevious)
    expect((yield* Frame.collect(first)).map(({ previous }) => previous)).toEqual([1, null, null])
    expect((yield* Effect.flip(Frame.check(crossed)))._tag).toBe("InvalidPlan")
  }))

  it.effect("window nodes are only valid in the projection of their own window", () => Effect.gen(function*() {
    const source = Frame.fromRows(readings)
    let borrowed: Frame.Expr<number | null> = Frame.literal(null)
    const report = source.pipe(Frame.window({
      partitionBy: () => [],
      orderBy: $ => [$.minutes.asc()],
      derive: ($, w) => {
        borrowed = w.lag($.minutes)
        return { previous: borrowed }
      },
    }))
    const nested = source.pipe(Frame.window({
      partitionBy: () => [],
      orderBy: $ => [$.minutes.asc()],
      derive: ($, w) => ({ previous: w.lag(Frame.ifElse(Frame.literal(true), $.minutes, w.lag($.minutes))) }),
    }))
    const row = report.pipe(Frame.derive(() => ({ wrong: Frame.ifElse(Frame.literal(true), 0, borrowed) })))
    const aggregate = report.pipe(Frame.summarize(() => ({ wrong: Frame.sum(Frame.ifElse(Frame.literal(true), 0, borrowed)) })))
    // @ts-expect-error The type system also rejects window nodes in a summary.
    const group = report.pipe(Frame.summarize(() => ({ wrong: borrowed })))
    for (const plan of [nested, row, aggregate, group]) {
      expect((yield* Effect.flip(Frame.check(plan)))._tag).toBe("InvalidPlan")
    }
  }))

  it.effect("window projections reject fields from a different query", () => Effect.gen(function*() {
    const source = Frame.fromRows(readings)
    let foreign: Frame.Expr<number> = Frame.literal(0)
    Frame.fromRows(readings).pipe(Frame.derive($ => ({ saved: foreign = $.minutes })))
    const report = source.pipe(Frame.window({
      frame: "whole-partition",
      partitionBy: $ => [$.route],
      derive: ($, w) => ({ peak: Frame.ifElse(Frame.literal(true), w.max($.minutes), foreign) }),
    }))
    expect((yield* Effect.flip(Frame.check(report)))._tag).toBe("InvalidPlan")
  }))
})

interface Arrival { readonly route: string; readonly sequence: number; readonly scheduled: number; readonly arrived: boolean }
class Feed extends Context.Service<Feed, { readonly region: string }>()("test/WindowFeed") { }

// The compiler checks public imports. Invalid queries never run.
export function windowContract(input: Frame<Arrival, Schema.SchemaError, Feed>) {
  const previous = input.pipe(Frame.window({
    partitionBy: $ => [$.route],
    orderBy: $ => [$.sequence.asc()],
    derive: ($, w) => ({ sequence: w.lag($.sequence), previousArrival: w.lag($.arrived) }),
  }))
  type WithPrevious = {
    readonly route: string
    readonly sequence: number | null
    readonly scheduled: number
    readonly arrived: boolean
    readonly previousArrival: boolean | null
  }
  expectTypeOf(previous).toEqualTypeOf<Frame<WithPrevious, Schema.SchemaError, Feed>>()

  const peak = previous.pipe(Frame.window({
    frame: "whole-partition",
    partitionBy: $ => [$.route],
    derive: ($, w) => ({ peak: w.max($.scheduled) }),
  }))
  interface WithPeak extends WithPrevious { readonly peak: number | null }
  expectTypeOf(peak).toEqualTypeOf<Frame<WithPeak, Schema.SchemaError, Feed>>()

  // @ts-expect-error lag requires an order.
  input.pipe(Frame.window({ partitionBy: () => [], derive: $ => ({ route: $.route }) }))
  // @ts-expect-error An empty list does not specify an order for lag.
  input.pipe(Frame.window({ partitionBy: () => [], orderBy: () => [], derive: $ => ({ route: $.route }) }))
  const conflicting = {
    frame: "whole-partition" as const, partitionBy: () => [], orderBy: () => [Frame.literal(0).asc()] as const,
    derive: () => ({ label: Frame.literal("all rows") }),
  }
  // @ts-expect-error Whole-partition mode rejects an order even when passed in a separate options object.
  input.pipe(Frame.window(conflicting))

  input.pipe(Frame.window({
    partitionBy: () => [],
    orderBy: $ => [$.sequence.asc()],
    derive: ($, w) => {
      // @ts-expect-error Ordered mode has no max.
      w.max($.sequence)
      // @ts-expect-error A window argument evaluates one row at a time.
      w.lag(Frame.count())
      // @ts-expect-error The new column becomes available in the next step.
      $.previousArrival
      return { previousArrival: w.lag($.arrived) }
    },
  }))
  input.pipe(Frame.window({
    frame: "whole-partition",
    partitionBy: () => [],
    derive: ($, w) => {
      // @ts-expect-error Whole-partition mode has no lag.
      w.lag($.sequence)
      // @ts-expect-error max requires an orderable type and rejects booleans.
      w.max($.arrived)
      // @ts-expect-error A window argument evaluates one row at a time.
      w.max(Frame.count())
      return { peak: w.max($.sequence) }
    },
  }))

  // @ts-expect-error A group aggregate cannot act as a window column.
  input.pipe(Frame.window({ frame: "whole-partition", partitionBy: () => [], derive: () => ({ wrong: Frame.count() }) }))
  const key = Symbol("column")
  const columns = { visible: Frame.literal(1), [key]: Frame.literal(2) }
  // @ts-expect-error Window column names must be strings.
  input.pipe(Frame.window({ frame: "whole-partition", partitionBy: () => [], derive: () => columns }))
}
