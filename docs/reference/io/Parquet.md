# Parquet

`@foldy/io` · namespace

Declare a single-file Parquet input or output. The IO package describes the file and the selected executor performs the read or write.

```ts
import { Parquet } from "@foldy/io"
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

## TypeScript

[`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md)

### Other import paths

- `import { Parquet } from "@foldy/io/files"` · `Parquet`

## See also

- [Plan a Parquet query](/foldy/docs/parquet.md)

[`Parquet.scan`](/foldy/docs/reference/io/Parquet.scan.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/files.ts#L11)
