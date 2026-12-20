# Polars.layerWithoutDependencies

`@foldy/polars` · value

Supply your own `FileWriter` to the Polars layer. The writer is a required dependency when the layer is built, even for a read.

```ts
import { Polars } from "@foldy/polars"
```

```text
Polars.layerWithoutDependencies.pipe(Layer.provide(writer))
```

## TypeScript

```ts
Layer.Layer<Executor, ExecutionFailed, FileWriter>
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"
import { Polars } from "@foldy/polars"

const layer = Polars.layerWithoutDependencies.pipe(
  Layer.provide(NodeFiles.layerWriter),
)
const plan = Parquet.scan<{ id: string }>("data.parquet", { id: true })
const check = Frame.check(plan).pipe(Effect.as("ok"), Effect.provide(layer))
console.log(JSON.stringify(await Effect.runPromise(check)))
```

Expected output

```json
"ok"
```

## Behavior

The example provides the standard writer explicitly. A custom writer must supply a staging path visible to the native driver. The driver opens its own input independently of that writer. If writes are unnecessary, use `Polars.layerReadOnly`.

Constructing a plan needs no driver. Building the layer loads the native library and can fail with `Frame.ExecutionFailed`. `Frame.check` verifies supported operations and declared fields without opening the file. The driver discovers physical types at execution. There is no automatic fallback to local execution.

## See also

- [Polars and Parquet](/foldy/docs/polars.md)

[`FileWriter`](/foldy/docs/reference/io/FileWriter.md) · [`FileWriterService`](/foldy/docs/reference/io/FileWriterService.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md) · [`Polars.layerReadOnly`](/foldy/docs/reference/polars/Polars.layerReadOnly.md) · [`Frame.Executor`](/foldy/docs/reference/frame/Frame.Executor.md) · [`Frame.ExecutionFailed`](/foldy/docs/reference/frame/Frame.ExecutionFailed.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/polars/src/index.ts#L12)
