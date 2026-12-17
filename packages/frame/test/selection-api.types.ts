// pack:local compiles this module in isolation to keep inferred exports portable
// for a rules package that has no dependency on the main Frame entry point.
import { Selection } from "@foldy/frame/selection"
import { Schema } from "effect"

export const Offer = Schema.Struct({
  title: Schema.String, price: Schema.NumberFromString, stock: Schema.Int,
}).pipe(Selection.withOptics)

export const price = Offer.optic($ => $.price)
export const title = Offer.optic("title")
export const read = price.read
export const lens = price.lens
export const lookup = Offer.optic
export const over = price.over
export const when = price.when
export const sale = price.when(p => p.gte(20))
export const markdown = sale.over(p => p.sub(2))
export const surplus = Selection.where(Offer, $ => $.stock.gt(100))
export const select = surplus.select
export const prices = surplus.select(price)
export const page = Selection.takeAt([0, 3]).select(title, price)
