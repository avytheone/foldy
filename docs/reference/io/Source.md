# Source

`@foldy/io` · namespace

Construct a lazy frame from delimited text or JSON Lines. Choose the decoder at the input boundary.

```ts
import { Source } from "@foldy/io"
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

A string denotes a local path. Provide `NodeFiles.layerFileSystem` on Bun or Node.js. For `ByteSource`, the caller owns the stream’s resources. Its errors and services pass through. Both forms also need the schema’s decoding services and a stream-capable executor such as `Frame.local`.

## TypeScript

[`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md)

## See also

- [Read JSON Lines](/foldy/docs/io.md)

[`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`ByteSource`](/foldy/docs/reference/io/ByteSource.md) · [`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/index.ts#L11)
