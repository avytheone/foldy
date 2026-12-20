# Destination.jsonl

`@foldy/io` · function

Write one compact JSON object followed by LF for each input row. Empty input contributes no records.

```ts
import { Destination } from "@foldy/io"
```

```text
Destination.jsonl("out.jsonl", { schema })
Destination.jsonl({ name, sink }, { schema })
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, type ByteDestination, type JsonlDestinationOptions } from "@foldy/io"

const data = Frame.fromRows([{ n: 2 }])
const target = {
  name: "response", sink: Sink.collect<Uint8Array>(),
} satisfies ByteDestination<readonly Uint8Array[]>
const write = Destination.jsonl(target, {
  schema: Schema.Struct({ n: Schema.Number }),
} satisfies JsonlDestinationOptions<{ n: number }>)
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
"{\"n\":2}\n"
```

## Behavior

The schema must encode a JSON-compatible object. A literal null, array or scalar at the top level is invalid. Represent missing properties explicitly in the schema. Encoding failures give `RecordError` with `schema`. A value that cannot be emitted as an object gives `shape`.

A path needs `FileWriter` and gives a sink returning void. A named `ByteDestination` retains the receiving sink’s result, errors and services. File mode is invalid for a byte sink. Encoding needs the schema’s output services. Use `Frame.run` with `Frame.local` or `Stream.run` on a stream.

A path defaults to `mode: "create"`. A collision produces `Frame.TargetExists`. Use `"replace"` for intentional replacement. The parent directory must exist. With a caller-supplied byte sink, the transport is responsible for handling partial output.

## TypeScript

Overload 1

```ts
<A extends object, R>(path: string, options: JsonlDestinationOptions<A, R>): FileSink<A, R>
```

Overload 2

```ts
<A extends object, R, B, E, SR>(output: ByteDestination<B, E, SR>, options: ForBytes<JsonlDestinationOptions<A, R>>): EncodedSink<A, B, E, R | SR>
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

- [Verify four data sources](/foldy/docs/examples/stats/source-parity.md)

[`JsonlDestinationOptions`](/foldy/docs/reference/io/JsonlDestinationOptions.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`RecordError`](/foldy/docs/reference/io/RecordError.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`FileError`](/foldy/docs/reference/io/FileError.md) · [`FileWriter`](/foldy/docs/reference/io/FileWriter.md) · [`ByteDestination`](/foldy/docs/reference/io/ByteDestination.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L80)
