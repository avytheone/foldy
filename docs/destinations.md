# Write CSV and JSONL

An **encoder** turns rows into bytes. A **sink** decides where those bytes go. Choose a stream for a client that can consume parts, or publish a complete file when readers must see the whole report at once.

**Encoding and delivery**. A build produces a report. What should happen to the bytes?

- Send a response → Stream. Send chunks as they are ready. If a later row fails, the client may have received a partial response.
- Publish a file → Staged write. Finish a temporary file before publishing it so readers do not open a half-written report.

Produce a CSV attachment and a JSON Lines archive from the same rows. After [setup](/foldy/docs/start.md), save each program separately in the workspace root and run it with Bun.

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

`Destination.csv` and `Destination.jsonl` produce ordinary Effect sinks. Use `Stream.run` directly when you already have a stream. The byte sink above collects a tiny attachment in memory. For larger responses supply a sink that forwards chunks as they arrive. Your transport controls partial writes and retries. [Byte stream to byte sink](/foldy/docs/examples/io/bytes.md).

## Define the wire format

- For CSV, list all **encoded** names in output order. Each name must be unique and nonempty. The schema must encode every cell as a string, including any missing-value convention. An empty result still gets a header. [Delimiter and quote rules](/foldy/docs/csv.md).
- For JSONL, encode an object per row. Arrays in place of records, `undefined`, `bigint` and nonfinite numbers require conversion. `Schema.BigIntFromString` can encode big integers as strings.
- Both encoders write UTF-8 and terminate records with LF. `maxRecordBytes` is a read option. Choose a sufficient limit when reading the output back.

For a nullable numeric field, use [a two-way codec](/foldy/docs/csv/#read-and-write-missing-numbers). It accepts two spellings for missing data, preserves zero and writes an empty cell for `null`.

## Publish a file

A file path makes ownership explicit. This program creates a temporary archive, attempts a second write and reads back the original. It removes the temporary directory when the scope closes.

```ts
import { join } from "node:path"
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const schema = Schema.Struct({ title: Schema.String, copies: Schema.Finite })
const list = Frame.fromRows([{ title: "Relay, Live", copies: 1 }])

const archive = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = join(yield* fs.makeTempDirectoryScoped(), "stock.jsonl")
  const write = list.pipe(Frame.run(Destination.jsonl(path, { schema })))
  yield* write
  const second = yield* write.pipe(
    Effect.as("created"),
    Effect.catchTag("TargetExists", () => Effect.succeed("already exists")),
  )
  const rows = yield* Frame.collect(Source.jsonl(path, { schema }))
  return { second, rows }
})
const services = Layer.merge(Frame.local, NodeFiles.layer)
const result = await Effect.runPromise(archive.pipe(Effect.scoped, Effect.provide(services)))
console.log(JSON.stringify(result))
```

```json
{"second":"already exists","rows":[{"title":"Relay, Live","copies":1}]}
```

The file contains a JSON number for `copies`. The second write used the default mode and reported `Frame.TargetExists`. Only that specific failure was handled. An unexpected encoding or filesystem error would still fail the program.

[convert.ts](/foldy/docs/examples/io/convert.md) reads JSONL and writes a CSV file. Substitute a path for the byte target and provide `Layer.merge(Frame.local, NodeFiles.layer)` from the [layer guide](/foldy/docs/layers.md). `NodeFiles.layerWriter` is enough for writes alone. The parent directory must exist.

`FileWriter.layer` stages a fresh file in a temporary directory next to the destination. On POSIX, permissions are restricted to at most `0600` subject to umask. The final operation depends on the mode.

| Mode | Publication |
| --- | --- |
| `"create"` (default) | Create a hard link. A collision gives `TargetExists`. Requires hard-link support. |
| `"replace"` | Rename the finished file over the existing path. |

Before publication, an encoding or write failure leaves the old file in place. The final commit is uninterruptible. Cancellation during commit or a later cleanup failure can leave a newly published file visible. The guarantee covers one local path.

## Handle failures and custom transports

`RecordError` identifies a logical output record, including the CSV header. `schema` points to encoding, `shape` to a format mismatch. `WriteError.operation` identifies `stage`, `write`, `publish` or `cleanup`. Invalid options produce `InvalidPlan`.

For an existing byte stream, use `FileWriter.sink({ path, mode: "create" })`. Build `FileWriter.layer` with your own `FileSystem.FileSystem` and `Path.Path` or implement `FileWriterService.publish`.

For a [native Parquet export](/foldy/docs/parquet.md), use `Frame.write(plan, Parquet.target(path))` on a supported plan such as `Parquet.scan`. A CSV source cannot be sent directly to that target. The local executor cannot write Parquet, and the Polars executor cannot consume `Source.csv`.

[Diagnose an encoding or publication error](/foldy/docs/troubleshooting/#RecordError.schema)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md) · [`NodeFiles.layer`](/foldy/docs/reference/io/node/NodeFiles.layer.md)
