import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { lowStock } from "./shelf.ts"

const orbit = { title: "Orbit", cents: 1400 }
const relay = { title: "Relay", cents: 1200 }
export const quotes = {
  missing: [orbit],
  complete: [orbit, relay],
  duplicate: [orbit, relay, { ...relay, cents: 1250 }],
}

export function match(key: keyof typeof quotes, how: "left" | "inner") {
  return lowStock(3).pipe(
    Frame.join(Frame.fromRows(quotes[key]), { on: ["title"], how, cardinality: "many-to-one" }),
    Frame.collect,
    Effect.result,
  )
}

if (import.meta.main) {
  const results = Effect.all({
    audit: match("missing", "left"),
    pricedOnly: match("missing", "inner"),
    ready: match("complete", "left"),
    ambiguous: match("duplicate", "left"),
  })
  console.log(JSON.stringify(await Effect.runPromise(results.pipe(Effect.provide(Frame.local))), null, 2))
}
