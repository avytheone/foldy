# `@foldy/io`

[Guide](https://avytheone.github.io/foldy/docs/io/) · [Read CSV](https://avytheone.github.io/foldy/docs/csv/) · [API](https://avytheone.github.io/foldy/docs/reference/#io) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [На русском](README.ru.md)

Read and write CSV and JSON Lines with Effect Schema. Use a file path or connect a byte stream and a sink from your application. Declare inputs and targets for [Parquet](https://avytheone.github.io/foldy/docs/parquet/).

## Read one sale from a stream

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const sale = Schema.Struct({ title: Schema.String, units: Schema.fromJsonString(Schema.Finite) })
const bytes = Stream.make("title,units\nRelay,2\n").pipe(Stream.encodeText)
const sales = Source.csv({ name: "till", bytes }, { schema: sale })

console.log(await Effect.runPromise(Frame.collect(sales).pipe(Effect.provide(Frame.local))))
```

`units` is now the number `2`. A blank or invalid numeric cell gives a `RecordError` with the source name and one-based record number.

## Add file access only where needed

Import `NodeFiles` from `@foldy/io/node`. Supply `Layer.merge(Frame.local, NodeFiles.layerFileSystem)` for a file reader or `Layer.merge(Frame.local, NodeFiles.layer)` for a file-to-file conversion.

[Two CSV files to one JSONL report](docs/csv-report.md) · [CSV dialect](https://avytheone.github.io/foldy/docs/csv/) · [Destinations](https://avytheone.github.io/foldy/docs/destinations/) · [Convert a file](https://avytheone.github.io/foldy/docs/examples/io/convert/)

## Plan a Parquet query

Declare the columns of a trusted file with [`Parquet.scan<Row>(path, columns)`](https://avytheone.github.io/foldy/docs/api/#Parquet.scan). For native writes pass `Parquet.target(path)` to `Frame.write`. Inspect the [plan](https://avytheone.github.io/foldy/docs/examples/io/parquet/) without a driver. Supply the [Polars executor](https://avytheone.github.io/foldy/docs/polars/) when you run it.

## Run from source

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

[Set up the workspace](https://avytheone.github.io/foldy/docs/start/) and run this command from its root.

```sh
bun packages/io/examples/bytes.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
