# Polars.layerReadOnly

`@foldy/polars` · value

Provide `Frame.Executor` for a Parquet read, preview or plan check. Native writes fail with `Frame.ExportDenied` before opening the input.

```ts
import { Polars } from "@foldy/polars"
```

```text
Frame.collect(plan).pipe(Effect.provide(Polars.layerReadOnly))
```

## TypeScript

```ts
Layer.Layer<Executor, ExecutionFailed, never>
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

## See also

- [Polars and Parquet](/foldy/docs/polars.md)

- [Move the report to Parquet](/foldy/docs/examples/polars/parquet-report.md)
- [Verify four data sources](/foldy/docs/examples/stats/source-parity.md)

[`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md) · [`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.ExportDenied`](/foldy/docs/reference/frame/Frame.ExportDenied.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutionFailed`](/foldy/docs/reference/frame/Frame.ExecutionFailed.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/polars/src/index.ts#L24)
