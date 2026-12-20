# JsonlDestinationOptions

`@foldy/io` · type

The required output codec and optional publication policy for a JSON Lines file.

```ts
import type { JsonlDestinationOptions } from "@foldy/io"
```

## TypeScript

```ts
interface JsonlDestinationOptions<A extends object, R = never> {
    readonly schema: Schema.ConstraintCodec<A, object, unknown, R>;
    readonly mode?: FileTarget["mode"];
}
```

- [`JsonlDestinationOptions.schema`](/foldy/docs/reference/io/JsonlDestinationOptions/#member-schema) — Encode each row as a JSON-compatible object. Convert bigint explicitly.
- [`JsonlDestinationOptions.mode`](/foldy/docs/reference/io/JsonlDestinationOptions/#member-mode) — A file path in create mode is protected against replacement. Set `replace` explicitly to overwrite it. Omit for a byte sink. Default `"create"`.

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

A path defaults to `mode: "create"`. A collision produces `Frame.TargetExists`. Use `"replace"` for intentional replacement. The parent directory must exist. With a caller-supplied byte sink, the transport is responsible for handling partial output.

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`JsonlOptions`](/foldy/docs/reference/io/JsonlOptions.md) · [`FileTarget`](/foldy/docs/reference/io/FileTarget.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L7)
