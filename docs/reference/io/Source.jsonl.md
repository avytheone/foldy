# Source.jsonl

`@foldy/io` · function

Read one UTF-8 JSON object per line. Supply a decoder for a single object. Each execution opens the source again.

```ts
import { Source } from "@foldy/io"
```

```text
Source.jsonl("events.jsonl", { schema: Event })
Source.jsonl({ name, bytes }, { schema: Event })
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type JsonlOptions } from "@foldy/io"

const bytes = Stream.make('{"n":1}\n{"n":2}').pipe(Stream.encodeText)
const options: JsonlOptions<{ n: number }> = {
  schema: Schema.Struct({ n: Schema.Number }),
  missingField: "reject",
}
const data = Source.jsonl({ name: "events", bytes }, options)
const read = Frame.collect(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"n":1},{"n":2}]
```

## Behavior

Use LF or CRLF. A final newline is optional. Empty input yields no rows. Blank lines, comments and a leading BOM fail parsing. Arrays, scalars and null at the top level fail the shape check. A property can be null if its schema permits it.

`missingField` defaults to `"reject"`, the only accepted policy. The decoder decides which properties are optional. Absent properties are never automatically filled with null. A positive safe `maxRecordBytes` limits each line to 1 MiB by default, including CR but excluding LF.

A string denotes a local path. Provide `NodeFiles.layerFileSystem` on Bun or Node.js. For `ByteSource`, the caller owns the stream’s resources. Its errors and services pass through. Both forms also need the schema’s decoding services and a stream-capable executor such as `Frame.local`.

Options are checked when the stream is opened. Invalid options, path and file-read errors produce `SourceError`. A malformed record or a decoder failure produces `RecordError`. Parsing stops at the failure. A successful preview may leave later records unchecked, even in the same byte chunk.

## TypeScript

```ts
<A extends object, R, I extends Input = string>(input: I, options: JsonlOptions<A, R>): Frame<A, InputError<I> | SourceError | RecordError, R | InputServices<I>>
```

### Supporting types

```ts
type Input = string | ByteSource<unknown, unknown>;
```

```ts
type InputError<I> = I extends ByteSource<infer E, unknown> ? E : never;
```

```ts
type InputServices<I> = I extends ByteSource<unknown, infer R> ? R : FileSystem.FileSystem;
```

## See also

- [Read JSON Lines](/foldy/docs/io.md)

- [Locate a broken line](/foldy/docs/examples/io/jsonl-report.md)
- [Send the order as CSV](/foldy/docs/examples/io/convert.md)
- [Stream a response without a file](/foldy/docs/examples/io/bytes.md)

[`JsonlOptions`](/foldy/docs/reference/io/JsonlOptions.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`ByteSource`](/foldy/docs/reference/io/ByteSource.md) · [`RecordError`](/foldy/docs/reference/io/RecordError.md) · [`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`SourceError`](/foldy/docs/reference/io/SourceError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/jsonl.ts#L16)
