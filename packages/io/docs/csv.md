# Read CSV

A **CSV reader** finds cell boundaries even when the data contains commas or line breaks. Then a schema turns the cell text into the values you need. Check the delimiter, header and rules for empty cells before trusting a total.

<!-- idea:csv -->

The distributor’s title “Relay, Live” contains a comma. The stock count next to it looks like a number, but a CSV decoder sees text. Make both rules explicit.

## Convert cells with Schema

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const Count = Schema.String.check(Schema.isPattern(/^\d+$/)).pipe(
  Schema.decodeTo(Schema.FiniteFromString),
)
const Stock = Schema.Struct({ title: Schema.String, copies: Count })
const bytes = Stream.make('title,copies\n"Relay, Live",1\nDunes,6\n').pipe(Stream.encodeText)
const low = Source.csv({ name: "supplier", bytes }, { schema: Stock }).pipe(
  Frame.where($ => $.copies.lt(3)),
  Frame.collect,
)
console.table(await Effect.runPromise(low.pipe(Effect.provide(Frame.local))))
```

The result contains one row. The comma stays in the title and `copies` is the number 1. The digit check rejects a blank or whitespace-only cell before conversion. If a column can contain a missing value, define its wire representation in the codec. [Run the same filter against a file and an array](../examples/csv-report.ts).

## Fix a header or delimiter

- The first record is the header. `header: true` is the only mode. Decoded names must be nonempty and unique. Spaces are preserved. You can rename wire keys with `Schema.encodeKeys`.
- Choose one printable ASCII delimiter other than `"`, or tab. Comma is the default. Set `delimiter: ";"` or `delimiter: "\t"` explicitly for those files.
- Every record must match the header width. Blank records count. With three columns, `,,` encodes three empty cells. An empty file, a BOM alone or a valid header alone produces zero rows. The schema checks required fields when it decodes data.

## Locate a malformed record

UTF-8 may begin with a BOM. Records end with LF or CRLF. The final line break is optional. Inside quotes, delimiters and line breaks stay intact. Double a quote to escape it. After a closing quote only a delimiter or the end of the record is valid. A bare CR outside quotes fails.

`RecordError.address.record` counts logical records starting at one, **including the header**. `address.line` points to the first physical line. If the first data record spans three lines, the following one is record 3 on line 5. Width errors have `reason: "shape"`. Broken quoting gives `"syntax"`. A decoder failure gives `"schema"` with the original error in `cause`.

## Set a byte budget

`maxRecordBytes` defaults to 1 MiB per logical record, including the header. It counts delimiters, quotes, embedded line breaks and the CR before a final LF. It excludes that LF and the initial BOM. The reader buffers the header and a record. Early stopping, file layers and failure handling follow the [same rules as JSON Lines](README.md).

[Why a record shop? Introduction to the Side B course](../../frame/docs/side-b.md)
