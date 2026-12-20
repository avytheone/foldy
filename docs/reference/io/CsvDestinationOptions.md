# CsvDestinationOptions

`@foldy/io` · type

An encoder from input row `A` to wire object `I`, ordered column names and optional formatting and file mode.

```ts
import type { CsvDestinationOptions } from "@foldy/io"
```

## TypeScript

```ts
interface CsvDestinationOptions<A extends object, I extends object, R = never> {
    readonly schema: Schema.ConstraintCodec<A, I, unknown, R>;
    readonly columns: readonly [
        StringKey<NoInfer<I>>,
        ...ReadonlyArray<StringKey<NoInfer<I>>>
    ];
    readonly delimiter?: string;
    readonly mode?: FileTarget["mode"];
}
```

- [`CsvDestinationOptions.schema`](/foldy/docs/reference/io/CsvDestinationOptions/#member-schema) — Encode every cell as a well-formed string.
- [`CsvDestinationOptions.columns`](/foldy/docs/reference/io/CsvDestinationOptions/#member-columns) — List every encoded key exactly once in output order. The list also supplies the header for an empty result.
- [`CsvDestinationOptions.delimiter`](/foldy/docs/reference/io/CsvDestinationOptions/#member-delimiter) — One printable ASCII character other than a double quote, or a tab. Default `","`.
- [`CsvDestinationOptions.mode`](/foldy/docs/reference/io/CsvDestinationOptions/#member-mode) — A file path in create mode is protected against replacement. Set `replace` explicitly to overwrite it. Omit for a byte sink. Default `"create"`.

### Supporting types

```ts
type StringKey<I> = Extract<{
    [K in keyof I]-?: I[K] extends string ? K : never;
}[keyof I], string>;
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

A path defaults to `mode: "create"`. A collision produces `Frame.TargetExists`. Use `"replace"` for intentional replacement. The parent directory must exist. With a caller-supplied byte sink, the transport is responsible for handling partial output.

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`CsvOptions`](/foldy/docs/reference/io/CsvOptions.md) · [`FileTarget`](/foldy/docs/reference/io/FileTarget.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/destination.ts#L14)
