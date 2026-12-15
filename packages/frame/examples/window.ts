import { Effect } from "effect"
import { Columns, Frame, Rows } from "@foldy/frame"

// On Tuesday nobody counted Relay. Which days can we actually compare?
const counts = Frame.fromRows([
  { title: "Relay", day: 1, copies: 5 },
  { title: "Relay", day: 2, copies: null },
  { title: "Orbit", day: 2, copies: 4 },
  { title: "Relay", day: 3, copies: 1 },
  { title: "Orbit", day: 3, copies: 2 },
])

const compare = (input: typeof counts) => input.pipe(
  Frame.window({
    partitionBy: $ => [$.title],
    orderBy: $ => [$.day.asc()],
    derive: ($, w) => ({ prior: w.lag($.copies) }),
  }),
  Rows.where($ => $.day.eq(3)),
  Columns.select($ => ({ title: $.title, drop: $.prior.sub($.copies) })),
  Rows.orderBy($ => [$.title.asc()]),
  Frame.collect,
)

const report = Effect.all({
  previousEntry: compare(counts),
  previousCount: compare(counts.pipe(Frame.requireValues("copies"))),
})

console.log(JSON.stringify(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))), null, 2))
