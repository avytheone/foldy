import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { shelf } from "./shelf.ts"

// A new release arrived in place of Mono. The expected delivery was just Orbit and Relay.
const after = Frame.fromRows([
  { title: "Relay", copies: 6 },
  { title: "Orbit", copies: 6 },
  { title: "Dunes", copies: 6 },
  { title: "Signals", copies: 2 },
])

const changes = shelf.pipe(
  Frame.diff(after, { key: ["title"], compare: ["copies"] }),
  Frame.collect,
)

console.log(JSON.stringify(await Effect.runPromise(changes.pipe(Effect.provide(Frame.local))), null, 2))
