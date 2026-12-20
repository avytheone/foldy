import { Frame, Time } from "@foldy/frame"
import { Context, Effect } from "effect"
import { expectTypeOf } from "vitest"

interface Reading {
  readonly sensor: string
  readonly id: number
  readonly time: Time.Instant
  readonly optional?: number | null
  readonly flag: boolean
  readonly note: string | null
  readonly missing: undefined
}

class Feed extends Context.Service<Feed, string>()("ordered/Feed") {}

export function checkWindowTypes(input: Frame<Reading, "lost", Feed>) {
  const plan = input.pipe(Frame.window({
    partitionBy: $ => [$.sensor],
    orderBy: $ => [$.time.asc(), $.id.asc()],
    derive: ($, w) => {
      expectTypeOf(w.lag($.optional)).toEqualTypeOf<Frame.Expr<number | null | undefined>>()
      expectTypeOf(w.lead($.flag, 2)).toEqualTypeOf<Frame.Expr<boolean | null>>()
      expectTypeOf(w.forwardFill($.optional)).toEqualTypeOf<Frame.Expr<number | null>>()
      expectTypeOf(w.backwardFill($.optional)).toEqualTypeOf<Frame.Expr<number | null>>()
      expectTypeOf(w.forwardFill($.time)).toEqualTypeOf<Frame.Expr<Time.Instant>>()
      expectTypeOf(w.backwardFill($.flag)).toEqualTypeOf<Frame.Expr<boolean>>()
      expectTypeOf(w.forwardFill($.missing)).toEqualTypeOf<Frame.Expr<null>>()
      expectTypeOf(w.rowNumber()).toEqualTypeOf<Frame.Expr<number>>()
      return { note: w.forwardFill($.note), prior: w.lag($.time, 2), next: w.lead($.id), position: w.rowNumber() }
    },
  }))
  interface Extended extends Reading {
    readonly prior: Time.Instant | null
    readonly next: number | null
    readonly position: number
  }
  expectTypeOf(plan).toEqualTypeOf<Frame<Extended, "lost", Feed>>()
  const direct = Frame.window(input, {
    partitionBy: () => [], orderBy: $ => [$.id.desc()],
    derive: ($, w) => ({ optional: w.backwardFill($.optional) }),
  })
  expectTypeOf<Frame.Row<typeof direct>["optional"]>().toEqualTypeOf<number | null>()
  const rows = Frame.collect(direct)
  expectTypeOf<Effect.Error<typeof rows>>().toEqualTypeOf<"lost" | Frame.Failure>()
  expectTypeOf<Effect.Services<typeof rows>>().toEqualTypeOf<Feed | Frame.Executor>()

  input.pipe(Frame.window({
    partitionBy: () => [], orderBy: $ => [$.id.asc()],
    derive: ($, w) => {
      // @ts-expect-error Offsets count rows and require numbers.
      w.lag($.id, "two")
      // @ts-expect-error Offset expressions are not constants.
      w.lead($.sensor, $.id)
      // @ts-expect-error A group result cannot supply a row input.
      w.forwardFill(Frame.sum($.optional))
      // @ts-expect-error A group result cannot supply a row input.
      w.backwardFill(Frame.max($.id))
      // @ts-expect-error lead preserves the row phase.
      w.lead(Frame.count())
      // @ts-expect-error Row numbers have no value operand.
      w.rowNumber($.id)
      return { rank: w.rowNumber() }
    },
  }))
  input.pipe(Frame.window({
    partitionBy: () => [], frame: "whole-partition",
    derive: ($, w) => {
      // @ts-expect-error A whole partition has no next row.
      w.lead($.id)
      // @ts-expect-error A whole partition has no running order.
      w.rowNumber()
      // @ts-expect-error Forward propagation needs orderBy.
      w.forwardFill($.note)
      // @ts-expect-error Backward propagation needs orderBy.
      w.backwardFill($.note)
      return { max: w.max($.id) }
    },
  }))
}
