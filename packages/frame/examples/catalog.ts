import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

class Available extends Frame.Filter("side-b/Available", {
  requires: { copies: Schema.NullOr(Schema.Number) },
  where: $ => $.copies.gt(0),
}) {}

const catalog = Frame.fromRows([
  { title: "Orbit", label: "Arc", copies: 2 },
  { title: "Dunes", label: null, copies: 6 },
  { title: "Relay", label: "Arc", copies: 1 },
  { title: "Demo", label: "Test", copies: null },
])

const available = catalog.pipe(
  Frame.where(Available),
  Frame.where($ => $.title.isIn(["Demo", "Test pressing"]).eq(false)),
)
const result = Effect.all({
  titles: available.pipe(Frame.distinct("title"), Frame.orderBy($ => [$.title.asc()]), Frame.collect),
  labels: available.pipe(Frame.summarize($ => ({ known: Frame.nUnique($.label) })), Frame.collect),
  display: available.pipe(Frame.select($ => ({ album: $.title, label: $.label.fillNull("Unknown") })), Frame.collect),
})

console.log(JSON.stringify(await Effect.runPromise(result.pipe(Effect.provide(Frame.local))), null, 2))
