# Polars.layer

`@foldy/polars` · value

Run Parquet plans with native output enabled. The layer supplies the standard Node.js file writer internally.

```ts
import { Polars } from "@foldy/polars"
```

```text
Frame.write(plan, target).pipe(Effect.provide(Polars.layer))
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
  const input = join(dir, "in.parquet")
  const output = join(dir, "out.parquet")
  pl.DataFrame({ name: ["Ada"] }).writeParquet(input)
  const scan = (path: string) =>
    Parquet.scan<{ name: string }>(path, { name: true })
  const write = Frame.write(scan(input), Parquet.target(output))
  const test = Effect.gen(function* () {
    yield* write
    const rows = yield* Frame.collect(scan(output))
    const collision = yield* Effect.flip(write)
    return { rows, secondWrite: collision instanceof Frame.TargetExists && collision._tag }
  })
  const result = await Effect.runPromise(test.pipe(Effect.provide(Polars.layer)))
  console.log(JSON.stringify(result))
} finally {
  await rm(dir, { recursive: true })
}
```

Expected output

```json
{"rows":[{"name":"Ada"}],"secondWrite":"TargetExists"}
```

## Behavior

Constructing a plan needs no driver. Building the layer loads the native library and can fail with `Frame.ExecutionFailed`. `Frame.check` verifies supported operations and declared fields without opening the file. The driver discovers physical types at execution. There is no automatic fallback to local execution.

Native export can retain physical Int64 columns without converting them to JavaScript. The writer stages the file first. The default target mode rejects collisions. A missing input or driver failure can give `Frame.ExecutionFailed`.

For JavaScript output avoid signed Int64, even inside nested values or on empty results. Project the column away or convert it to text. UInt64 is a bigint. Inner and left joins reject signed Int64 and nested fields even outside the key. Semi and anti check only key types. Ordered windows run natively. Streams, snapshots, whole-partition maxima, exact arithmetic and quantiles are local operations.

## See also

- [Polars and Parquet](/foldy/docs/polars.md)

- [Save totals inside Polars](/foldy/docs/examples/polars/write-parquet.md)

[`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`NodeFiles.layerWriter`](/foldy/docs/reference/io/node/NodeFiles.layerWriter.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutionFailed`](/foldy/docs/reference/frame/Frame.ExecutionFailed.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/polars/src/index.ts#L22)
