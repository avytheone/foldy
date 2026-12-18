# Read a CSV file

Read a stock file, convert counts to numbers and list items with fewer than three copies. One title contains a comma. A blank count means nobody checked the shelf.

**CSV parsing**. A log row reads 17,"Paris, FR",200. How many fields are there?

- Split at every comma → 4 pieces. The comma inside the location shifted the status into a fourth column.
- Read CSV quotes → 3 fields. Paris, FR stays together. The status still arrives as text until you decode it.

## Open a file

After [setup](/foldy/docs/start.md), save this as `read.ts` and run `bun read.ts`. It creates a temporary directory, writes a CSV file and removes the directory when `Effect.scoped` closes.

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const Count = Schema.String.check(Schema.isPattern(/^\d+$/)).pipe(
  Schema.decodeTo(Schema.FiniteFromString),
)
const Stock = Schema.Struct({ title: Schema.String, copies: Count })

const read = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const path = join(yield* fs.makeTempDirectoryScoped(), "stock.csv")
  yield* fs.writeFileString(path, 'title,copies\n"Relay, Live",1\nDunes,6\n')

  const stock = Source.csv(path, { schema: Stock })
  return yield* stock.pipe(Frame.where($ => $.copies.lt(3)), Frame.collect)
})

const services = Layer.merge(NodeFiles.layerFileSystem, Frame.local)
const rows = await Effect.runPromise(read.pipe(Effect.scoped, Effect.provide(services)))
console.log(JSON.stringify(rows))
```

```json
[{"title":"Relay, Live","copies":1}]
```

For your own file, replace the three lines from `const fs` through `writeFileString` with `const path = "./stock.csv"`. Relative paths start at the working directory. `NodeFiles.layerFileSystem` supplies the `FileSystem` needed to read the path. `Frame.local` supplies the `Frame.Executor` needed to run the query.

`Frame.Row<typeof stock>` is `typeof Stock.Type`. The codec requires digits before conversion to a finite number, so a blank count cannot silently become zero. Expect `SourceError` for a failure opening the file and `RecordError` for a bad record. Both remain in the error type of `Frame.collect`.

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

The result contains one row. The comma stays in the title and `copies` is the number 1. The digit check rejects a blank or whitespace-only cell before conversion. If a column can contain a missing value, define its wire representation in the codec. [Run the same filter against a file and an array](/foldy/docs/examples/io/csv-report.md) or [combine two CSV files into one report](/foldy/docs/csv-report.md).

## Read and write missing numbers

Suppose an older exporter used empty cells for missing times and a newer one writes the word `null`. Accept both. Write just one representation so new files are consistent. The order of the union matters when encoding a missing value.

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"

const Milliseconds = Schema.Union([
  Schema.Literal("").transform("null"),
  Schema.String,
]).pipe(Schema.decodeTo(Schema.fromJsonString(Schema.NullOr(Schema.Finite))))
const Row = Schema.Struct({ service: Schema.String, ms: Milliseconds })
const bytes = Stream.make("service,ms\napi,0\nweb,\ncdn,null\n").pipe(Stream.encodeText)
const calls = Source.csv({ name: "input", bytes }, { schema: Row })
const out = Destination.csv({ name: "out", sink: Sink.collect<Uint8Array>() }, {
  schema: Row, columns: ["service", "ms"],
})
const run = Effect.gen(function* () {
  const rows = yield* Frame.collect(calls)
  const chunks = yield* Frame.run(Frame.fromRows(rows), out)
  const csv = yield* Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)
  return { rows, csv }
})
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "rows":[{"service":"api","ms":0},{"service":"web","ms":null},{"service":"cdn","ms":null}],
  "csv":"service,ms\napi,0\nweb,\ncdn,\n"
}
```

Both missing values decode to `null`. The first matching encoder writes an empty cell. Zero remains zero. Here numeric text must be a finite JSON number. A cell containing `?` fails in `Source.csv` with the original record address. A row with too few cells fails the shape check before the codec runs.

Use the decoded column in [a grouped report](/foldy/docs/group-report.md) and check [the denominator](/foldy/docs/missing-values.md) before [writing the result](/foldy/docs/destinations.md).

## Fix a header or delimiter

- The first record is the header. `header: true` is the only mode. Decoded names must be nonempty and unique. Spaces are preserved. You can rename wire keys with `Schema.encodeKeys`.
- Choose one printable ASCII delimiter other than `"`, or tab. Comma is the default. Set `delimiter: ";"` or `delimiter: "\t"` explicitly for those files.
- Every record must match the header width. Blank records count. With three columns, `,,` encodes three empty cells. An empty file, a BOM alone or a valid header alone produces zero rows. The schema checks required fields when it decodes data.

## Locate a malformed record

UTF-8 may begin with a BOM. Records end with LF or CRLF. The final line break is optional. Inside quotes, delimiters and line breaks stay intact. Double a quote to escape it. After a closing quote only a delimiter or the end of the record is valid. A bare CR outside quotes fails.

`RecordError.address.record` counts logical records starting at one, **including the header**. `address.line` points to the first physical line. If the first data record spans three lines, the following one is record 3 on line 5. Width errors have `reason: "shape"`. Broken quoting gives `"syntax"`. A decoder failure gives `"schema"` with the original error in `cause`.

## Check the error address

Use the bytes an application might receive in an upload. The first data record spans two physical lines. In the next record, `bad` cannot decode as a number.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const bytes = Stream.make('n,comment\n1,"two\nlines"\nbad,end\n').pipe(Stream.encodeText)
const data = Source.csv({ name: "upload", bytes }, {
  schema: Schema.Struct({ n: Schema.fromJsonString(Schema.Finite), comment: Schema.String }),
})
const result = Frame.collect(data).pipe(
  Effect.catchTag("RecordError", e => Effect.succeed([e.reason, e.address.record, e.address.line])),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(result)))
```

```json
["schema",3,4]
```

The handler recovers from the failed read as a whole. It cannot resume at the next record. To quarantine bad values, read the fields as strings and validate them separately. Structural CSV failures will still stop the read.

## Set a byte budget

`maxRecordBytes` defaults to 1 MiB per logical record, including the header. It counts delimiters, quotes, embedded line breaks and the CR before a final LF. It excludes that LF and the initial BOM. The reader buffers the header and a record. Early stopping, file layers and failure handling follow the [same rules as JSON Lines](/foldy/docs/io.md).

[Write CSV and JSONL](/foldy/docs/destinations.md) · [Compare sources](/foldy/docs/source-parity.md)

## API in this code

[`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md)
