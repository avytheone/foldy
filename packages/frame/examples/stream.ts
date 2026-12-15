import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"

const Sale = Schema.Struct({ title: Schema.String, units: Schema.Finite })
const feed = Frame.fromStream(Stream.make(
  { title: "Orbit", units: 2 },
  { title: "Dunes", units: 1 },
  { title: "Relay", units: "?" },
), { schema: Sale })

// Each run starts a new subscription to this repeatable stream.
export const readFeed = Effect.gen(function*() {
  const seen: string[] = []
  const preview = yield* Frame.preview(feed, { rows: 2 })
  const stream = yield* Frame.stream(feed).pipe(
    Stream.runForEach(sale => Effect.sync(() => seen.push(sale.title))),
    Effect.result,
  )
  const collect = yield* Frame.collect(feed).pipe(Effect.result)
  return {
    preview,
    seen,
    streamError: stream._tag === "Failure" ? stream.failure._tag : null,
    collectError: collect._tag === "Failure" ? collect.failure._tag : null,
  }
})

if (import.meta.main) console.log(JSON.stringify(await Effect.runPromise(readFeed.pipe(Effect.provide(Frame.local))), null, 2))
