# Destination.csv

`@foldy/io` · function

Build an Effect sink that writes a header and one UTF-8 CSV record per input row. An empty table still writes the header.

```ts
import { Destination } from "@foldy/io"
```

```text
Destination.csv("out.csv", { schema, columns })
Destination.csv({ name, sink }, { schema, columns })
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, type ByteDestination, type CsvDestinationOptions } from "@foldy/io"

const data = Frame.fromRows([{ n: 2 }])
const target = {
  name: "response", sink: Sink.collect<Uint8Array>(),
} satisfies ByteDestination<readonly Uint8Array[]>
const write = Destination.csv(target, {
  schema: Schema.Struct({ n: Schema.NumberFromString }),
  columns: ["n"],
} satisfies CsvDestinationOptions<{ n: number }, { n: string }>)
const result = data.pipe(
  Frame.run(write),
  Effect.flatMap(chunks =>
    Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))
```

Expected output

```json
"n\n2\n"
```

## Behavior

List all encoded field names exactly once, in output order. `columns` cannot be empty. Every encoded cell must be a well-formed string, including the representation of a missing value. The default delimiter is comma. An alternative must be one printable ASCII character other than a double quote, or tab.

Quoted text escapes quotes by doubling them. Each record ends in LF. Empty or duplicate column lists and invalid delimiters give `Frame.InvalidPlan`. For `RecordError.reason`, `schema` indicates a failed encode and `shape` can indicate a mismatch between `columns` and the encoded fields. On output, the first data record has number two.

A path needs `FileWriter` and gives a sink returning void. A named `ByteDestination` retains the receiving sink’s result, errors and services. File mode is invalid for a byte sink. Encoding needs the schema’s output services. Use `Frame.run` with `Frame.local` or `Stream.run` on a stream.

A path defaults to `mode: "create"`. A collision produces `Frame.TargetExists`. Use `"replace"` for intentional replacement. The parent directory must exist. With a caller-supplied byte sink, the transport is responsible for handling partial output.

## TypeScript

Overload 1

```ts
<A extends object, I extends object, R>(path: string, options: CsvDestinationOptions<A, I, R>): FileSink<A, R>
```

Overload 2

```ts
<A extends object, I extends object, R, B, E, SR>(output: ByteDestination<B, E, SR>, options: ForBytes<CsvDestinationOptions<A, I, R>>): EncodedSink<A, B, E, R | SR>
```

### Supporting types

```ts
type FileSink<A, R> = EncodedSink<A, void, FileError, FileWriter | R>;
```

```ts
type EncodedSink<A, B, E, R> = Sink.Sink<B, A, never, E | Frame.InvalidPlan | RecordError, R>;
```

```ts
type ForBytes<Options> = Options & {
    readonly mode?: never;
};
```

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

- [Send the order as CSV](/foldy/docs/examples/io/convert.md)
- [Stream a response without a file](/foldy/docs/examples/io/bytes.md)
- [Verify four data sources](/foldy/docs/examples/stats/source-parity.md)

[`CsvDestinationOptions`](/foldy/docs/reference/io/CsvDestinationOptions.md) · [`ByteDestination`](/foldy/docs/reference/io/ByteDestination.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`FileWriter`](/foldy/docs/reference/io/FileWriter.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`RecordError`](/foldy/docs/reference/io/RecordError.md) · [`FileError`](/foldy/docs/reference/io/FileError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L97)
