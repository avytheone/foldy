# NodeFiles.layer

`@foldy/io/node` · value

Provide `FileSystem` and `FileWriter` together, using the same file system. Use this layer for conversions that read and write paths in one Effect.

```ts
import { NodeFiles } from "@foldy/io/node"
```

```text
Layer.merge(Frame.local, NodeFiles.layer)
```

## TypeScript

```ts
Layer.Layer<FileWriter | FileSystem, never, never>
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Destination, Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const schema = Schema.Struct({ n: Schema.Number })
const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/events.jsonl"
  const input = Frame.fromRows([{ n: 3 }])
  yield* Frame.run(input, Destination.jsonl(path, { schema }))
  return yield* Frame.collect(Source.jsonl(path, { schema }))
})
const live = Layer.merge(Frame.local, NodeFiles.layer)
const result = await Effect.runPromise(demo.pipe(
  Effect.scoped, Effect.provide(live),
))
console.log(JSON.stringify(result))
```

Expected output

```json
[{"n":3}]
```

## See also

- [Services and layers](/foldy/docs/layers.md)

- [Send the order as CSV](/foldy/docs/examples/io/convert.md)
- [Verify four data sources](/foldy/docs/examples/stats/source-parity.md)

[`NodeFiles.layerWriter`](/foldy/docs/reference/io/node/NodeFiles.layerWriter.md) · [`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`FileWriter`](/foldy/docs/reference/io/FileWriter.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/node.ts#L15)
