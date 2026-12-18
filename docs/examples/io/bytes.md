# Stream a response without a file

The word Relay spans two chunks and comes back intact as a single CSV cell. No filesystem layer is needed.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/io/examples/bytes.ts
```

[io/examples/bytes.ts](https://github.com/avytheone/foldy/blob/main/packages/io/examples/bytes.ts)

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"

// The network split one title across two chunks.
const bytes = Stream.make('{"title":"Orbit","copies":4}\n{"title":"Re', 'lay","copies":1}\n').pipe(Stream.encodeText)
const album = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const csv = Destination.csv({ name: "response", sink: Sink.collect<Uint8Array>() }, {
  schema: Schema.Struct({ title: Schema.String, copies: Schema.FiniteFromString }),
  columns: ["title", "copies"],
})
const report = Source.jsonl({ name: "stock", bytes }, { schema: album }).pipe(
  Frame.where($ => $.copies.lt(3)),
  Frame.run(csv),
  Effect.flatMap(chunks => Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)),
)

// This tiny example collects the response in memory. A real sink can send it chunk by chunk.
console.log(await Effect.runPromise(report.pipe(Effect.provide(Frame.local))))
```

An encoder turns rows into bytes. A sink decides where those bytes go. Choose a stream for a client that can consume parts, or publish a complete file when readers must see the whole report at once.

[Write CSV and JSONL](/foldy/docs/destinations.md)

## API in this code

[`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
