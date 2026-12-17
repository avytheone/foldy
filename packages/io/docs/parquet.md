# Plan a Parquet query

**Parquet** stores data by column. When you need a few fields from a wide archive, a reader can often skip most of the data. A scan describes which file and columns to read. A compatible executor does the reading.

<!-- idea:parquet -->

The till keeps a year of receipts in Parquet. The report needs only the title and quantity. Declare those columns with `@foldy/io` and let the application choose an executor when it runs the report.

## Select trusted columns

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

The output is `["file.parquet", "frame.filter"]`. You can build and inspect the query without a driver or a file. The [full example](../examples/parquet.ts) groups the receipts by title. Both `preview` and `save` are lazy Effects requiring `Frame.Executor`.

Use one local file path. Each field in `Sale` needs a matching `true` entry. Other physical columns can stay in the archive. Match the actual file types and nullability. A scan trusts the declared types and skips per-row Effect Schema decoding. For validation of incoming text records use [CSV](csv.md) or [JSON Lines](README.md).

## Choose an executor

With [Polars](../../polars/docs/README.md), run `await Effect.runPromise(preview.pipe(Effect.provide(Polars.layerReadOnly)))`. For `save`, supply `Polars.layer` so the executor can write the result.

`Frame.check(paid)` checks the operations and declared columns without reading the file. At execution the driver opens the input and discovers its physical types. `Frame.local` rejects the scan with `UnsupportedOperation` for `file.parquet`.

`Parquet.target(path)` asks the engine to write directly to Parquet. The default `"create"` mode fails with `TargetExists` if the destination exists. To replace it, pass `{ mode: "replace" }`. The [file writer](destinations.md) publishes the completed file. For a row sink such as `Destination.csv`, use `Frame.run` with an executor that can stream rows.

[Why a record shop? Introduction to the Side B course](../../frame/docs/side-b.md)
