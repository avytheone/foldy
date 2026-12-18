# Plan a Parquet report

Frame.explain lists file.parquet, the query steps and agg.count. No file or driver is needed.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/io/examples/parquet.ts
```

[io/examples/parquet.ts](https://github.com/avytheone/foldy/blob/main/packages/io/examples/parquet.ts)

```ts
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"

// The archive also contains receipt numbers. The report only requests two columns.
type Sale = { title: string; units: number }
export const report = Parquet.scan<Sale>("sales.parquet", { title: true, units: true }).pipe(
  Frame.where($ => $.units.gt(0)),
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize(() => ({ receipts: Frame.count() })),
)

// The application supplies Frame.Executor when it runs either Effect.
export const preview = Frame.preview(report, { rows: 10 })
export const save = Frame.write(report, Parquet.target("receipts.parquet"))

if (import.meta.main) console.log(Frame.explain(report).requires)
```

Parquet stores data by column. When you need a few fields from a wide archive, a reader can often skip most of the data. A scan describes which file and columns to read. A compatible executor does the reading.

[Plan a Parquet query](/foldy/docs/parquet.md)

## API in this code

[`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.count`](/foldy/docs/reference/frame/Frame.count.md) · [`Frame.preview`](/foldy/docs/reference/frame/Frame.preview.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md)
