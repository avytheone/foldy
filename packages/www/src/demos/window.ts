import { Effect } from "effect"
import { Frame } from "@foldy/frame"

export const counts = [
  { title: "Relay", day: 1, copies: 5 },
  { title: "Relay", day: 2, copies: null },
  { title: "Relay", day: 3, copies: 1 },
]
const source = Frame.fromRows(counts)
const compare = (input: typeof source) => input.pipe(
  Frame.window({
    partitionBy: $ => [$.title],
    orderBy: $ => [$.day.asc()],
    derive: ($, w) => ({ prior: w.lag($.copies), from: w.lag($.day) }),
  }),
  Frame.derive($ => ({ drop: $.prior.sub($.copies) })),
  Frame.orderBy($ => [$.day.asc()]),
  Frame.collect,
)
export const windows = await Effect.runPromise(Effect.all([
  compare(source), compare(source.pipe(Frame.requireValues("copies"))),
]).pipe(Effect.provide(Frame.local)))
