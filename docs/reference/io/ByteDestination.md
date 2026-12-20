# ByteDestination

`@foldy/io` · type

A nonempty diagnostic name and a sink accepting UTF-8 byte chunks. `B` is the sink result, `E` its errors and `R` its services.

```ts
import type { ByteDestination } from "@foldy/io"
```

## TypeScript

```ts
interface ByteDestination<B, E = never, R = never> {
    readonly name: string;
    readonly sink: Sink.Sink<B, Uint8Array, never, E, R>;
}
```

- [`ByteDestination.name`](/foldy/docs/reference/io/ByteDestination/#member-name) — Nonempty output label for encoding diagnostics. Supply no filesystem mode for a byte sink.
- [`ByteDestination.sink`](/foldy/docs/reference/io/ByteDestination/#member-sink) — Consumer of encoded byte chunks. `Frame.run` returns its result and preserves its failures and required services.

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

A byte chunk may contain many records. To decode a response, stream the bytes through `Stream.decodeText()`. Avoid collecting all bytes of an unbounded export. File publication and rollback are outside this contract.

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`ByteSource`](/foldy/docs/reference/io/ByteSource.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L23)
