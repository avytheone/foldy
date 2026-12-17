import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"
import { Effect, Schema } from "effect"

const Offer = Schema.Struct({
  title: Schema.String, price: Schema.NullOr(Schema.Number), copies: Schema.Int,
}).pipe(Selection.withOptics)
const title = Offer.optic("title")
const price = Offer.optic($ => $.price)

// These choices can live in a separate module that imports only Selection and Schema.
function promotion(minPrice: number, minCopies: number) {
  const sale = Selection.where(Offer, $ => $.price.gte(minPrice).and($.copies.gte(minCopies)))
  return { tags: sale.select(title, price), prices: sale.select(price) }
}

const relay = { title: "Relay", price: 20, copies: 1 }
export const catalog = Frame.fromRows([
  { title: "Orbit", price: 18, copies: 2 },
  relay,
  { title: "Mono", price: 22, copies: 3 },
  { title: "Dunes", price: null, copies: 6 },
])

export function markdown(minPrice: number, minCopies = 1) {
  const { tags, prices } = promotion(minPrice, minCopies)
  return Effect.all({
    selected: catalog.pipe(Frame.select(tags), Frame.collect),
    revised: catalog.pipe(Frame.update(prices, p => p.sub(2)), Frame.collect),
  })
}

if (import.meta.main) {
  const alternatives = Frame.vary(relay, price.lens, [18, 20, 22])
  const sample = Selection.takeAt([-1, 0]).select(title, price)
  const report = Effect.all({
    offers: markdown(20), ends: catalog.pipe(Frame.select(sample), Frame.collect), cases: Frame.collect(alternatives),
  })
  const { offers, ends, cases } = await Effect.runPromise(report.pipe(Effect.provide(Frame.local)))
  console.table(offers.selected)
  console.table(offers.revised)
  console.table(ends)
  console.table(cases)
}
