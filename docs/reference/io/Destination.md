# Destination

`@foldy/io` · namespace

Encode a stream of rows as CSV or JSON Lines. Choose a local path or supply a named byte sink.

```ts
import { Destination } from "@foldy/io"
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

A path needs `FileWriter` and gives a sink returning void. A named `ByteDestination` retains the receiving sink’s result, errors and services. File mode is invalid for a byte sink. Encoding needs the schema’s output services. Use `Frame.run` with `Frame.local` or `Stream.run` on a stream.

## TypeScript

[`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md)

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L127)
