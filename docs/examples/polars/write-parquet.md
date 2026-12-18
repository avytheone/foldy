# Save totals inside Polars

The native write produces a new Parquet file. A separate query checks its two rows.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/polars/examples/write-parquet.ts
```

[polars/examples/write-parquet.ts](https://github.com/avytheone/foldy/blob/main/packages/polars/examples/write-parquet.ts)

```ts
import assert from "node:assert/strict"
import { join } from "node:path"
import { Effect, FileSystem, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const example = Effect.gen(function*() {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const source = join(dir, "sales.parquet")
  const output = join(dir, "sold.parquet")
  yield* Effect.try(() => pl.DataFrame({ title: ["Relay", "Orbit", "Relay"], units: [2, 2, 1] })
    .withColumns(pl.col("units").cast(pl.Float64)).writeParquet(source))

  const sales = Parquet.scan<{ title: string; units: number }>(source, { title: true, units: true })
  const report = sales.pipe(
    Frame.groupBy($ => ({ title: $.title })),
    Frame.summarize($ => ({ sold: Frame.sum($.units) })),
  )
  // The write stays in Polars. Only the verification query returns rows to this program.
  yield* report.pipe(Frame.write(Parquet.target(output)))
  const saved = Parquet.scan<{ title: string; sold: number }>(output, { title: true, sold: true })
  const rows = yield* saved.pipe(Frame.orderBy($ => [$.title.asc()]), Frame.collect)
  assert.deepEqual(rows, [{ title: "Orbit", sold: 2 }, { title: "Relay", sold: 3 }])
  return rows
})

const live = Layer.merge(Polars.layer, NodeFiles.layerFileSystem)
console.table(await Effect.runPromise(example.pipe(Effect.scoped, Effect.provide(live))))
```

Polars is a query engine that can read columnar files, filter and group the data before returning it to your program. It is most useful when the input is large and the answer fits in a small table.

[Polars and Parquet](/foldy/docs/polars.md)

## API in this code

[`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Frame.groupBy`](/foldy/docs/reference/frame/Frame.groupBy.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md) · [`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md)
