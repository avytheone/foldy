import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { lowStock, shelf } from "../../../frame/examples/shelf.ts"
import { catalog, markdown } from "../../../frame/examples/optics.ts"
import { match, quotes } from "../../../frame/examples/join.ts"
import { readFeed } from "../../../frame/examples/stream.ts"
import { day } from "../../../frame/examples/snapshot.ts"
import { bill } from "../../../frame/examples/restock.ts"
import { tryTills } from "../../../frame/examples/layers.ts"

// Run the same programs as the CLI at build time. The browser only switches between bounded results.
const demo = Effect.all({
  stock: Frame.collect(shelf),
  offers: Frame.collect(catalog),
  markdowns: Effect.forEach([1, 2, 3, 4], minCopies =>
    Effect.forEach([18, 19, 20, 21, 22, 23], minPrice =>
      Effect.map(markdown(minPrice, minCopies), result => ({ minPrice, minCopies, ...result })))),
  filters: Effect.forEach([1, 2, 3, 4, 5, 6, 7], n => Frame.collect(lowStock(n))),
  joins: Effect.forEach(["complete", "missing", "duplicate"] as const, key => Effect.all({
    quotes: Effect.succeed(quotes[key]), left: match(key, "left"), inner: match(key, "inner"),
  })),
  feed: readFeed,
  separate: day(false),
  shared: day(true),
  order: bill,
  tills: tryTills,
})

export const { stock, offers, markdowns, filters, joins, feed, separate, shared, order, tills } =
  await Effect.runPromise(demo.pipe(Effect.provide(Frame.local)))
