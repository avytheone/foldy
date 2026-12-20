# Read JSON Lines

**JSON Lines** puts one JSON value on each line. For an event log, read one object at a time and check it against a **schema**, the rules for the fields and types your program expects. You can point straight to a bad line.

**JSON Lines and schemas**. A log promises a numeric duration in milliseconds. Both lines are valid JSON.

- Number → { "ms": 80 }. The parsed value already has the expected type.
- String → { "ms": "80" }. A number-only schema rejects this. If the producer sends strings, specify how to decode them.

The online till sends one JSON object per line. The first two sales are fine. The third is missing a quantity. We need an error that tells the cashier which line to fix.

## Decode a record

Install IO in your [ESM project](/foldy/docs/start.md). Save the program as `feed.ts` and run `bun feed.ts`.

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/io@0.1.0
```

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const Sale = Schema.Struct({ title: Schema.String, units: Schema.Finite })
const bytes = Stream.make(
  '{"title":"Relay","units":2}\n',
  '{"title":"Orbit","units":1}\n',
  '{"title":"Relay"}\n',
).pipe(Stream.encodeText)

const check = Source.jsonl({ name: "online", bytes }, { schema: Sale }).pipe(
  Frame.stream,
  Stream.runDrain,
  Effect.catchTag("RecordError", error => Effect.succeed({
    line: error.address.record, reason: error.reason,
  })),
)
console.log(await Effect.runPromise(check.pipe(Effect.provide(Frame.local))))
```

You get `{ line: 3, reason: "schema" }`. [The file example](/foldy/docs/examples/io/jsonl-report.md) fixes the third line and reruns the report. The resulting sales are Orbit × 1 and Relay × 3.

Each requested object passes through the row schema **once**, before filtering or selecting columns. An omitted required field still fails even if the report drops that column. `Schema.NullOr` permits an explicit null. `Schema.optionalKey` permits an absent property. `missingField: "reject"` is the only mode. Defaults and extra keys follow the schema.

## Read a local file

Use `Source.jsonl("sales.jsonl", { schema: Sale })`. In Node.js or Bun, provide `Layer.merge(Frame.local, NodeFiles.layerFileSystem)` with `NodeFiles` from `@foldy/io/node`. The root `@foldy/io` import works with application-owned bytes. The stream retains its own errors and service requirements.

Each run opens a fresh handle and reads in 64 KiB chunks. The handle closes on completion, failure, early stop or interruption. A finalizer failure surfaces as a defect. Concurrent runs have independent positions. Use a [snapshot](/foldy/docs/streams-and-snapshots.md) when two reports must see the same records.

## Validate the whole feed

Drain `Frame.stream(source)` without a limit as above. `preview`, `limit` and `Stream.take` can stop before malformed data, even inside a chunk already read from disk. A zero limit on a simple stream can avoid opening the file altogether. See [results and failures](/foldy/docs/large-inputs.md).

- Supply one JSON object per line, UTF-8 without a BOM, using LF or CRLF. The final newline is optional. Empty input gives an empty frame. Blank lines, comments, arrays, scalars and malformed UTF-8 fail.
- `maxRecordBytes` defaults to 1 MiB per line, counting bytes before LF including CR. Set a positive safe integer. Memory also includes the decoded text and object.
- `JSON.parse` keeps the last duplicate property and parses numbers as JavaScript numbers. Store large IDs as strings. For exact integers consider `Schema.BigIntFromString`.

## Diagnose the failure

`SourceError` carries `file`, `operation` and `cause` for bad options, opening or reading. `RecordError` carries `address.file` and one-based `address.record`. Its `reason` is `encoding`, `syntax`, `shape`, `schema` or `size`. The cause may contain record data. Avoid copying it into public logs. Errors stop the read.

Both this reader and [CSV](/foldy/docs/csv.md) produce streams for `Frame.local`. Use a [destination](/foldy/docs/destinations.md) to encode the result. For a trusted columnar archive, declare a [Parquet scan](/foldy/docs/parquet.md) and supply a compatible executor.

[Read a CSV file](/foldy/docs/csv.md) · [Write a JSONL archive](/foldy/docs/destinations.md)

## API in this code

[`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`Frame.stream`](/foldy/docs/reference/frame/Frame.stream.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
