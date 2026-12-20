# Source.csv

`@foldy/io` · function

Parse UTF-8 CSV and decode each data record into a typed row. Supply one row schema. Cells reach the decoder as strings.

```ts
import { Source } from "@foldy/io"
```

```text
Source.csv("data.csv", { schema: Row })
Source.csv({ name, bytes }, { schema: Row, delimiter: ";" })
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type ByteSource, type CsvOptions } from "@foldy/io"

const input: ByteSource = {
  name: "stock.csv",
  bytes: Stream.make("title,n\nA,2\n").pipe(Stream.encodeText),
}
const Row = Schema.Struct({ title: Schema.String, n: Schema.fromJsonString(Schema.Finite) })
const options: CsvOptions<typeof Row.Type> = { schema: Row }
const data = Source.csv(input, options)
const read = Frame.collect(data).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"title":"A","n":2}]
```

## Behavior

A header is required. `header` defaults to true and has no other supported value. Names must be unique and nonempty. `delimiter` defaults to comma. Use a single printable ASCII character other than a double quote, or a tab. Each record must have the header width.

For an empty cell and the text `null` to mean the same thing, normalize the empty cell to the JSON text `null` with `Schema.Literal("").transform("null")`. Decode the normalized value with `Schema.fromJsonString(Schema.NullOr(Schema.Finite))`. The CSV guide includes the complete codec for reading and writing.

Quoted cells may include delimiters and newlines. Escape a quote by doubling it. Empty cells remain empty strings. The example rejects a blank. With this workspace’s `Schema.FiniteFromString`, a blank would become zero. An empty file, a BOM alone or a valid header alone yields no rows.

`maxRecordBytes` must be a positive safe integer. The default is 1 MiB per logical record, including the header. Quotes and embedded line breaks count. The initial BOM and terminating LF are excluded. The CR before LF counts.

A string denotes a local path. Provide `NodeFiles.layerFileSystem` on Bun or Node.js. For `ByteSource`, the caller owns the stream’s resources. Its errors and services pass through. Both forms also need the schema’s decoding services and a stream-capable executor such as `Frame.local`.

Options are checked when the stream is opened. Invalid options, path and file-read errors produce `SourceError`. A malformed record or a decoder failure produces `RecordError`. Parsing stops at the failure. A successful preview may leave later records unchecked, even in the same byte chunk.

## TypeScript

```ts
<A extends object, R, I extends Input = string>(input: I, options: CsvOptions<A, R>): Frame<A, InputError<I> | SourceError | RecordError, R | InputServices<I>>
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

- [Read a CSV file](/foldy/docs/csv.md)

- [Read the distributor’s CSV](/foldy/docs/examples/io/csv-report.md)
- [Send the order as CSV](/foldy/docs/examples/io/convert.md)
- [Verify four data sources](/foldy/docs/examples/stats/source-parity.md)

[`CsvOptions`](/foldy/docs/reference/io/CsvOptions.md) · [`ByteSource`](/foldy/docs/reference/io/ByteSource.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`RecordError`](/foldy/docs/reference/io/RecordError.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`SourceError`](/foldy/docs/reference/io/SourceError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/csv.ts#L20)
