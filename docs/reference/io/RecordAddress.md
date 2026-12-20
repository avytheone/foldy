# RecordAddress

`@foldy/io` · type

The source or destination name and a one-based logical record number. CSV counts the header as record one. The optional `line` is the starting physical line for CSV input.

```ts
import type { RecordAddress } from "@foldy/io"
```

## TypeScript

```ts
interface RecordAddress {
    readonly file: string;
    readonly record: number;
    readonly line?: number;
}
```

- [`RecordAddress.file`](/foldy/docs/reference/io/RecordAddress/#member-file) — Path or application-supplied byte stream label.
- [`RecordAddress.record`](/foldy/docs/reference/io/RecordAddress/#member-record) — One-based logical record number. In CSV the header counts as record 1. In JSON Lines the number is the line number.
- [`RecordAddress.line`](/foldy/docs/reference/io/RecordAddress/#member-line) — Starting physical line of an input CSV record, counted from one. Quoted newlines can separate it from `record`.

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

A quoted newline can make `record` and `line` differ. JSON Lines and encoded output can omit `line`. Use the record number when it is absent.

## See also

- [Read a CSV file](/foldy/docs/csv.md)

[`RecordError`](/foldy/docs/reference/io/RecordError.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/errors.ts#L4)
