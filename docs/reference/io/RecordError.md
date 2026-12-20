# RecordError

`@foldy/io` · class

A single input or output record failed. Inspect `address` and `reason` first. The original `cause` may contain record data.

```ts
import { RecordError } from "@foldy/io"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type RecordError, type RecordAddress } from "@foldy/io"

const bytes = Stream.make("n\nbad\n").pipe(Stream.encodeText)
const data = Source.csv({ name: "rows.csv", bytes }, {
  schema: Schema.Struct({ n: Schema.fromJsonString(Schema.Finite) }),
})
const read = Frame.collect(data).pipe(
  Effect.catchTag("RecordError", (error: RecordError) => {
    const at: RecordAddress = error.address
    return Effect.succeed({ reason: error.reason, record: at.record, line: at.line })
  }),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
{"reason":"schema","record":2,"line":2}
```

## Behavior

`encoding` indicates invalid UTF-8. `syntax` means the text cannot be parsed. `shape` includes a wrong CSV width or a non-object JSON value. `schema` points to decoding or encoding, and `size` to the byte limit. A failed read cannot resume at the next record.

## TypeScript

```ts
new (args: { readonly address: RecordAddress; readonly reason: "encoding" | "syntax" | "shape" | "schema" | "size"; readonly cause: unknown; }): RecordError
```

```ts
message: string
cause: unknown
_tag: "RecordError"
address: RecordAddress
reason: "schema" | "encoding" | "syntax" | "shape" | "size"
```

- [`RecordError._tag`](/foldy/docs/reference/io/RecordError/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`RecordError.message`](/foldy/docs/reference/io/RecordError/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.
- [`RecordError.cause`](/foldy/docs/reference/io/RecordError/#member-cause) — Original failure. Narrow this value before inspecting it. It may contain input data or local paths.
- [`RecordError.address`](/foldy/docs/reference/io/RecordError/#member-address) — Location in the input or encoded output. Use `RecordAddress.record` even when no physical line is available.
- [`RecordError.reason`](/foldy/docs/reference/io/RecordError/#member-reason) — Distinguishes encoding, syntax, record shape, schema and byte limit failures. For `RecordError.schema` inspect the codec and the original cause.

## Troubleshooting

- [`RecordError.encoding`](/foldy/docs/troubleshooting/#RecordError.encoding) — The record contains invalid UTF-8. Confirm the source encoding and transcode the bytes before parsing. Check `address` for the record number.
- [`RecordError.syntax`](/foldy/docs/troubleshooting/#RecordError.syntax) — Check CSV quoting across physical lines or JSON syntax on the indicated line. See [a malformed record](/foldy/docs/csv/#locate-a-malformed-record).
- [`RecordError.shape`](/foldy/docs/troubleshooting/#RecordError.shape) — For CSV, compare the number of fields and encoded names with the header. For JSONL, check that each record is an object.
- [`RecordError.schema`](/foldy/docs/troubleshooting/#RecordError.schema) — Read `address` and inspect `cause`. On input, compare the raw cells with the [CSV decoder](/foldy/docs/csv/#convert-cells-with-schema). On output, check the [encoder](/foldy/docs/destinations/#define-the-wire-format) against the actual row, including missing fields.
- [`RecordError.size`](/foldy/docs/troubleshooting/#RecordError.size) — Check the size of one record against `maxRecordBytes`. A missing closing quote can make several CSV lines part of one record.

## See also

- [Read a CSV file](/foldy/docs/csv.md)

[`RecordAddress`](/foldy/docs/reference/io/RecordAddress.md) · [`SourceError`](/foldy/docs/reference/io/SourceError.md) · [`WriteError`](/foldy/docs/reference/io/WriteError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/errors.ts#L22)
