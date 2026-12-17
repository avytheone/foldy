# Write CSV and JSONL

An **encoder** turns rows into bytes. A **sink** decides where those bytes go. Choose a stream for a client that can consume parts, or publish a complete file when readers must see the whole report at once.

<!-- idea:sink -->

The distributor needs a CSV attachment. The store also wants a JSON Lines archive. Use the same query and choose an encoder and destination for each consumer.

## Write into an Effect sink

```ts
import { Effect, Schema, Sink, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Destination } from "@foldy/io"

const list = Frame.fromRows([{ title: "Relay, Live", copies: 1 }])
const csv = Destination.csv({ name: "attachment", sink: Sink.collect<Uint8Array>() }, {
  schema: Schema.Struct({ title: Schema.String, copies: Schema.FiniteFromString }),
  columns: ["title", "copies"],
})
const attachment = list.pipe(
  Frame.run(csv),
  Effect.flatMap(chunks => Stream.fromIterable(chunks).pipe(Stream.decodeText(), Stream.mkString)),
)
console.log(await Effect.runPromise(attachment.pipe(Effect.provide(Frame.local))))
```

The output is two lines. The encoder converts the count to text and quotes the title because it contains a comma.

```csv
title,copies
"Relay, Live",1
```

`Destination.csv` and `Destination.jsonl` produce ordinary Effect sinks. Use `Stream.run` directly when you already have a stream. The byte sink above collects a tiny attachment in memory. For larger responses supply a sink that forwards chunks as they arrive. Your transport controls partial writes and retries. [Byte stream to byte sink](../examples/bytes.ts).

## Define the wire format

- For CSV, list all **encoded** names in output order. Each name must be unique and nonempty. The schema must encode every cell as a string, including any missing-value convention. An empty result still gets a header. [Delimiter and quote rules](csv.md).
- For JSONL, encode an object per row. Arrays in place of records, `undefined`, `bigint` and nonfinite numbers require conversion. `Schema.BigIntFromString` can encode big integers as strings.
- Both encoders write UTF-8 and terminate records with LF. `maxRecordBytes` is a read option. Choose a sufficient limit when reading the output back.

## Publish a file

[convert.ts](../examples/convert.ts) reads JSONL and writes a CSV file. Substitute a path for the byte target and provide `Layer.merge(Frame.local, NodeFiles.layer)` from the [layer guide](../../frame/docs/layers.md). `NodeFiles.layerWriter` is enough for writes alone. The parent directory must exist.

`FileWriter.layer` stages a fresh file in a temporary directory next to the destination. On POSIX, permissions are restricted to at most `0600` subject to umask. The final operation depends on the mode.

| Mode | Publication |
| --- | --- |
| `"create"` (default) | Create a hard link. A collision gives `TargetExists`. Requires hard-link support. |
| `"replace"` | Rename the finished file over the existing path. |

Before publication, an encoding or write failure leaves the old file in place. The final commit is uninterruptible. Cancellation during commit or a later cleanup failure can leave a newly published file visible. The guarantee covers one local path.

## Handle failures and custom transports

`RecordError` identifies a logical output record, including the CSV header. `schema` points to encoding, `shape` to a format mismatch. `WriteError.operation` identifies `stage`, `write`, `publish` or `cleanup`. Invalid options produce `InvalidPlan`.

For an existing byte stream, use `FileWriter.sink({ path, mode: "create" })`. Build `FileWriter.layer` with your own `FileSystem.FileSystem` and `Path.Path` or implement `FileWriterService.publish`. For a [native Parquet export](parquet.md), use `Frame.write(plan, Parquet.target(path))` with a compatible executor.

[Why a record shop? Introduction to the Side B course](../../frame/docs/side-b.md)
