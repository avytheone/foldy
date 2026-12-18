# A bad receipt after two good ones

Preview succeeds. A streaming consumer sees two titles before SchemaError. Collection fails without a partial array.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/stream.ts
```

[frame/examples/stream.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/stream.ts)

```ts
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
```

Decide what the caller may see if the last row is bad. Collecting waits for the full array. A stream can deliver early rows while the rest are still arriving. A consumer that writes those rows needs a plan for a late error.

[Results and failures](/foldy/docs/results.md)

## API in this code

[`Frame.fromStream`](/foldy/docs/reference/frame/Frame.fromStream.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
