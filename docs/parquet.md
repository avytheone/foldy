# Plan a Parquet query

**Parquet** stores data by column. When you need a few fields from a wide archive, a reader can often skip most of the data. A scan describes which file and columns to read. A compatible executor does the reading.

**Columnar storage**. Each log record has 30 fields. You need the mean duration by host.

- Whole record → 30 fields. Request bodies and headers travel with the two relevant values.
- Select columns → 2 fields. A Parquet reader can skip the other columns. Bytes saved depend on compression and the reader.

The till keeps a year of receipts in Parquet. The report needs only the title and quantity. Declare those columns with `@foldy/io` and let the application choose an executor when it runs the report.

## Select trusted columns

After [setup](/foldy/docs/start.md), save the program in the workspace root and run `bun plan.ts`.

```ts
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"

type Sale = { title: string; units: number }
const sales = Parquet.scan<Sale>("sales.parquet", { title: true, units: true })
const paid = sales.pipe(Frame.where($ => $.units.gt(0)))

console.log(Frame.explain(paid).requires)
export const preview = Frame.preview(paid, { rows: 10 })
export const save = Frame.write(paid, Parquet.target("paid.parquet"))
```

The output is `["file.parquet", "frame.filter"]`. You can build and inspect the query without a driver or a file. The [full example](/foldy/docs/examples/io/parquet.md) groups the receipts by title. Both `preview` and `save` are lazy Effects requiring `Frame.Executor`.

Use one local file path. Each field in `Sale` needs a matching `true` entry. Other physical columns can stay in the archive. Match the actual file types and nullability. A scan trusts the declared types and skips per-row Effect Schema decoding. For validation of incoming text records use [CSV](/foldy/docs/csv.md) or [JSON Lines](/foldy/docs/io.md).

## Choose an executor

With [Polars](/foldy/docs/polars.md), run `await Effect.runPromise(preview.pipe(Effect.provide(Polars.layerReadOnly)))`. For `save`, supply `Polars.layer` so the executor can write the result.

`Frame.check(paid)` checks the operations and declared columns without reading the file. At execution the driver opens the input and discovers its physical types. `Frame.local` rejects the scan with `UnsupportedOperation` for `file.parquet`.

`Parquet.target(path)` asks the engine to write directly to Parquet. The default `"create"` mode fails with `TargetExists` if the destination exists. To replace it, pass `{ mode: "replace" }`. The [file writer](/foldy/docs/destinations.md) publishes the completed file. For a row sink such as `Destination.csv`, use `Frame.run` with an executor that can stream rows.

## Convert a small CSV to Parquet

There is no single executor for this plan. `Source.csv` produces a stream. `Frame.local` can read it but rejects `frame.write`. The Polars executor accepts the Parquet target but rejects `frame.fromStream` and `frame.fromRows`. Switching layers halfway through one lazy plan will not move its data.

For a bounded batch, validate and collect the rows locally, use the native `nodejs-polars` driver to write a new **temporary** file, then open it through Foldy to check the result. Run this as `bun convert.ts` after [setup](/foldy/docs/start.md).

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet, Source } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const schema = Schema.Struct({
  title: Schema.String,
  units: Schema.fromJsonString(Schema.Finite),
})
const bytes = Stream.make("title,units\nRelay,2\nOrbit,1\n").pipe(Stream.encodeText)
const csv = Source.csv({ name: "sales.csv", bytes }, { schema })
const batch = await Effect.runPromise(csv.pipe(
  Frame.collect({ maxRows: 1000 }), Effect.provide(Frame.local),
))

const folder = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const path = join(folder, "sales.parquet")
  pl.DataFrame([
    pl.Series("title", batch.map(row => row.title), pl.String),
    pl.Series("units", batch.map(row => row.units), pl.Float64),
  ]).writeParquet(path)

  type Sale = typeof schema.Type
  const verify = Parquet.scan<Sale>(path, { title: true, units: true }).pipe(
    Frame.orderBy($ => [$.title.asc()]), Frame.collect(), Effect.provide(Polars.layerReadOnly),
  )
  console.log(JSON.stringify(await Effect.runPromise(verify)))
} finally {
  await rm(folder, { recursive: true })
}
```

```json
[{"title":"Orbit","units":1},{"title":"Relay","units":2}]
```

The limit rejects row 1,001. It does not bound the number of bytes in each field. The batch and native columns must both fit in memory. The direct driver call writes to a fresh temporary directory and has none of the publication safeguards of `Frame.write`. For a large or shared archive, use a separate ingestion step that owns file creation and publication.

[Run a grouped report with the Polars executor](/foldy/docs/polars.md)

## API in this code

[`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md)
