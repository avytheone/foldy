import { Effect } from "effect"
import { Agg, Frame, Rows } from "@foldy/frame"

const sales = Frame.fromRows([
  { title: "Relay", channel: "shop", units: 1 },
  { title: "Orbit", channel: "shop", units: 2 },
  { title: "Relay", channel: "web", units: 2 },
  { title: "Relay", channel: "shop", units: 1 },
])

// Each title/channel pair must have at most one value before the pivot.
const sheet = sales.pipe(
  Frame.groupBy($ => ({ title: $.title, channel: $.channel })),
  Frame.summarize($ => ({ copies: Agg.sum($.units) })),
  Frame.pivot({ index: ["title"], columns: "channel", values: "copies", levels: ["shop", "web"], fill: 0 }),
  Rows.orderBy($ => [$.title.asc()]),
)
const chart = sheet.pipe(Frame.unpivot({ columns: ["shop", "web"], namesTo: "channel", valuesTo: "copies" }))
const views = Effect.all({ sheet: Frame.collect(sheet), chart: Frame.collect(chart) })

console.log(JSON.stringify(await Effect.runPromise(views.pipe(Effect.provide(Frame.local))), null, 2))
