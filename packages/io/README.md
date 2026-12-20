# `@foldy/io`

Turn bytes into a typed Foldy frame with Effect Schema. Read or write CSV and JSON Lines through a stream, a sink or a local file. For Parquet, declare the scan or destination here and supply an executor when you run it.

[Read CSV](https://avytheone.github.io/foldy/docs/csv/) · [Write a file](https://avytheone.github.io/foldy/docs/destinations/) · [Examples](https://avytheone.github.io/foldy/docs/examples/?pkg=io&format=repo) · [API](https://avytheone.github.io/foldy/docs/reference/#io) · [npm](https://www.npmjs.com/package/@foldy/io) · [На русском](README.ru.md)

**Experimental public preview. Breaking changes are possible before 1.0.** [Release notes](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.md)

## Install

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/io@0.1.0
```

Use the same version for all Foldy packages in a project.

Save the program below as `main.ts` in an ESM project and run `node main.ts` on Node.js 24 or `bun main.ts`.

## Which record failed?

One title contains a comma. The CSV reader handles the quotes. Require digits before converting the count to a number. This accepts `02` and rejects `?` or a blank cell.

![Two versions of record 2. The count 02 decodes to 2. A question mark leads to RecordError.](docs/example.svg)

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"

const Count = Schema.String.check(Schema.isPattern(/^\d+$/)).pipe(
  Schema.decodeTo(Schema.FiniteFromString),
)
const sale = Schema.Struct({ title: Schema.String, units: Count })

const read = (cell: string) => {
  const csv = 'title,units\n"Orbit, Live",' + cell + '\n'
  const bytes = Stream.make(csv).pipe(Stream.encodeText)
  return Source.csv({ name: "till", bytes }, { schema: sale }).pipe(
    Frame.collect,
    Effect.catchTag("RecordError", e => Effect.succeed({
      reason: e.reason, record: e.address.record,
    })),
  )
}

const run = Effect.all({ valid: read("02"), invalid: read("?") })
console.log(JSON.stringify(await Effect.runPromise(run.pipe(Effect.provide(Frame.local)))))
```

```json
{
  "valid":[{"title":"Orbit, Live","units":2}],
  "invalid":{"reason":"schema","record":2}
}
```

The header is **record 1**. The first sale is **record 2**, even if a quoted title spans several lines. [`RecordError`](https://avytheone.github.io/foldy/docs/reference/io/RecordError/) also identifies the source. The handler catches only bad records. Opening or reading the source can still fail separately.

## Choose a boundary

- **Application stream.** The example needs only `Frame.local`. [Convert a JSON Lines stream to CSV](https://avytheone.github.io/foldy/docs/examples/io/bytes/) with `Destination.csv` and `Frame.run`.
- **Files.** Import `NodeFiles` from `@foldy/io/node`. Use `Layer.merge(Frame.local, NodeFiles.layerFileSystem)` to read a file or `Layer.merge(Frame.local, NodeFiles.layer)` for a [file-to-file conversion](https://avytheone.github.io/foldy/docs/examples/io/convert/).
- **Parquet.** [`Parquet.scan`](https://avytheone.github.io/foldy/docs/reference/io/Parquet.scan/) declares trusted columns. [`Parquet.target`](https://avytheone.github.io/foldy/docs/reference/io/Parquet.target/) names the output for `Frame.write`. [Polars](https://avytheone.github.io/foldy/docs/polars/) executes these native operations. A scan assumes the declared types match the file.

## Run from source

[Clone the repository](https://avytheone.github.io/foldy/docs/start/) and run `bun install --frozen-lockfile` at its root.

This [inventory example](https://avytheone.github.io/foldy/docs/examples/io/csv-report/) creates a temporary CSV file and lists the titles with fewer than three copies.

```sh
bun packages/io/examples/csv-report.ts
```

Next, [join two CSV files and save the report as JSON Lines](https://avytheone.github.io/foldy/docs/csv-report/).

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
