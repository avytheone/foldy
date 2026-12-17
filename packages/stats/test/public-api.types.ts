// pack:local compiles this as an external consumer, including declaration emit.
import { Selection } from "@foldy/frame/selection"
import { type OlsFit, type PcaFit, Stats } from "@foldy/stats"
import { Schema } from "effect"

export const methods = Stats
export const { describe, correlation, ols, glm, pca, bootstrapMean } = Stats

const Offer = Schema.Struct({ price: Schema.Number, copies: Schema.Int, shop: Schema.String }).pipe(Selection.withOptics)
const price = Offer.optic("price")
const copies = Offer.optic("copies")
const shop = Offer.optic("shop")
export const prices = describe(price)
export const association = correlation({ x: price, y: copies })
export const train = ols({ response: copies, predictors: { ask: price } })
export const bootstrap = bootstrapMean({ value: price, clusterBy: shop })
export const profile = pca({ columns: { price, copies }, axes: ["volume"], rowOrder: [shop] })

export const rebind = (fit: OlsFit<{ x: number }, "x">) =>
  Stats.predict(fit, { as: "expected", predictors: { x: price } })
export const project = (fit: PcaFit<{ x: number }, "x", "volume">) =>
  Stats.project(fit, { axes: ["volume"], columns: { x: price } })
