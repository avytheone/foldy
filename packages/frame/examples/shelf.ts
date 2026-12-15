import { Effect } from "effect"
import { Frame, Rows } from "@foldy/frame"

export const shelf = Frame.fromRows([
  { title: "Orbit", copies: 2 },
  { title: "Dunes", copies: 6 },
  { title: "Relay", copies: 1 },
  { title: "Mono", copies: 3 },
])

export const lowStock = (below: number) => shelf.pipe(
  Rows.where($ => $.copies.lt(below)),
  Rows.orderBy($ => [$.copies.asc(), $.title.asc()]),
)

if (import.meta.main) {
  const report = lowStock(3).pipe(Frame.collect, Effect.provide(Frame.local))
  console.table(await Effect.runPromise(report))
}
