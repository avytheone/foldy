# Parquet.scan

`@foldy/io` · function

Build a lazy plan for trusted columns of one local Parquet file. Specify the row type explicitly.

```ts
import { Parquet } from "@foldy/io"
```

```text
Parquet.scan<{ id: string }>("data.parquet", { id: true })
```

Result `Frame<A>`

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

Declare every column of `A` with `true`, including optional fields. Use a smaller `A` to select part of a file. Physical types and nullability must already match. This boundary does not decode or coerce values. The Polars driver reads one local file without glob expansion or Hive partition discovery.

Constructing a plan needs no driver. Building the layer loads the native library and can fail with `Frame.ExecutionFailed`. `Frame.check` verifies supported operations and declared fields without opening the file. The driver discovers physical types at execution. There is no automatic fallback to local execution.

For JavaScript output avoid signed Int64, even inside nested values or on empty results. Project the column away or convert it to text. UInt64 is a bigint. Inner and left joins reject signed Int64 and nested fields even outside the key. Semi and anti check only key types. Ordered windows run natively. Streams, snapshots, whole-partition maxima, exact arithmetic and quantiles are local operations.

## TypeScript

```ts
<A extends object>(path: string, columns: { readonly [K in keyof A]-?: true; }): Frame<A>
```

### Other import paths

- `import { Parquet } from "@foldy/io/files"` · `Parquet.scan`

## See also

- [Plan a Parquet query](/foldy/docs/parquet.md)

- [Plan a Parquet report](/foldy/docs/examples/io/parquet.md)
- [Move the report to Parquet](/foldy/docs/examples/polars/parquet-report.md)
- [Save totals inside Polars](/foldy/docs/examples/polars/write-parquet.md)

[`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md) · [`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`parquetKind`](/foldy/docs/reference/io/files/parquetKind.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/files.ts#L13)
