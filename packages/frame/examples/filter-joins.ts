import { Frame } from "@foldy/frame"
import { Effect } from "effect"

// Two sales of the same item, and two catalog entries for that item.
// Only the existence of a match matters. The catalog ID stays on the right.
const sales = Frame.fromRows([
  { id: 11, sku: 1 }, { id: 12, sku: 1 },
  { id: 13, sku: 2 }, { id: 14, sku: null },
])
const entries = Frame.fromRows([
  { id: "A", sku: 1 }, { id: "B", sku: 1 }, { id: "C", sku: null },
])

const query = Effect.gen(function*() {
  const semi = yield* sales.pipe(
    Frame.join(entries, { on: ["sku"], how: "semi", cardinality: "many-to-many" }),
    Frame.collect,
  )
  const anti = yield* Frame.collect(Frame.join(sales, entries, {
    on: ["sku"], how: "anti", cardinality: "many-to-many",
  }))
  return { semi: semi.map(row => row.sku), anti: anti.map(row => row.sku), unmatchedIds: anti.map(row => row.id) }
})

console.log(JSON.stringify(await Effect.runPromise(query.pipe(Effect.provide(Frame.local))), null, 2))
