# Polars

`@foldy/polars` · namespace

Native execution layers for supported Parquet plans. Use `Frame` operations to build the query and choose a layer at execution.

```ts
import { Polars } from "@foldy/polars"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const path = join(dir, "data.parquet")
  pl.DataFrame({ id: ["A", "B"] }).writeParquet(path)
  const data = Parquet.scan<{ id: string }>(path, { id: true })
  const read = Frame.collect(data).pipe(Effect.provide(Polars.layerReadOnly))
  console.log(JSON.stringify(await Effect.runPromise(read)))
} finally {
  await rm(dir, { recursive: true })
}
```

Expected output

```json
[{"id":"A"},{"id":"B"}]
```

## Behavior

Constructing a plan needs no driver. Building the layer loads the native library and can fail with `Frame.ExecutionFailed`. `Frame.check` verifies supported operations and declared fields without opening the file. The driver discovers physical types at execution. There is no automatic fallback to local execution.

For JavaScript output avoid signed Int64, even inside nested values or on empty results. Project the column away or convert it to text. UInt64 is a bigint. Inner and left joins reject signed Int64 and nested fields even outside the key. Semi and anti check only key types. Ordered windows run natively. Streams, snapshots, whole-partition maxima, exact arithmetic and quantiles are local operations.

## TypeScript

[`Polars.layerWithoutDependencies`](/foldy/docs/reference/polars/Polars.layerWithoutDependencies.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md)

## See also

- [Polars and Parquet](/foldy/docs/polars.md)

[`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md) · [`Polars.layerWithoutDependencies`](/foldy/docs/reference/polars/Polars.layerWithoutDependencies.md) · [`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/polars/src/index.ts#L18)
