# CsvOptions

`@foldy/io` · type

Input settings for one CSV source. The required row decoder fixes the decoded row type `A` and its context `R`.

```ts
import type { CsvOptions } from "@foldy/io"
```

## TypeScript

```ts
interface CsvOptions<A extends object, R = never> {
    readonly schema: Schema.ConstraintDecoder<A, R>;
    readonly header?: true;
    readonly delimiter?: string;
    readonly maxRecordBytes?: number;
}
```

- [`CsvOptions.schema`](/foldy/docs/reference/io/CsvOptions/#member-schema) — Decode named cells from strings. Define what an empty string means.
- [`CsvOptions.header`](/foldy/docs/reference/io/CsvOptions/#member-header) — The first logical record must contain unique, nonempty names. Only true is supported. Default `true`.
- [`CsvOptions.delimiter`](/foldy/docs/reference/io/CsvOptions/#member-delimiter) — One printable ASCII character other than a double quote, or a tab. Default `","`.
- [`CsvOptions.maxRecordBytes`](/foldy/docs/reference/io/CsvOptions/#member-maxRecordBytes) — Positive safe integer limiting one record in bytes. An oversized record gives `RecordError.size`. Default `1048576`.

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

`maxRecordBytes` must be a positive safe integer. The default is 1 MiB per logical record, including the header. Quotes and embedded line breaks count. The initial BOM and terminating LF are excluded. The CR before LF counts.

## See also

- [Read a CSV file](/foldy/docs/csv.md)

[`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`CsvDestinationOptions`](/foldy/docs/reference/io/CsvDestinationOptions.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/csv.ts#L8)
