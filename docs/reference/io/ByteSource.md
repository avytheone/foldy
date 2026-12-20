# ByteSource

`@foldy/io` · type

A named Effect stream of byte chunks. Use it for uploads, in-memory tests and transports that already supply a stream.

```ts
import type { ByteSource } from "@foldy/io"
```

## TypeScript

```ts
interface ByteSource<E = never, R = never> {
    readonly name: string;
    readonly bytes: Stream.Stream<Uint8Array, E, R>;
}
```

- [`ByteSource.name`](/foldy/docs/reference/io/ByteSource/#member-name) — Nonempty diagnostic label. A URI can serve as a label. The caller must supply the actual bytes.
- [`ByteSource.bytes`](/foldy/docs/reference/io/ByteSource/#member-bytes) — Stream of chunks. A chunk can cross a record or UTF-8 character boundary. Stream errors and services stay in the frame type.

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

Use a nonempty diagnostic name. It can be a URI. The parser can handle a record split across chunks and several records per chunk. Only the complete byte sequence needs to be valid UTF-8. Stream failures `E` and requirements `R` survive without adding a file system.

## See also

- [Read a CSV file](/foldy/docs/csv.md)

[`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`ByteDestination`](/foldy/docs/reference/io/ByteDestination.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/file.ts#L9)
