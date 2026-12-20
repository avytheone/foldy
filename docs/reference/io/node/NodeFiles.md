# NodeFiles

`@foldy/io/node` · namespace

Node.js and Bun layers for reading paths and publishing files. Import them through `@foldy/io/node`.

```ts
import { NodeFiles } from "@foldy/io/node"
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

## TypeScript

[`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`NodeFiles.layerWriter`](/foldy/docs/reference/io/node/NodeFiles.layerWriter.md) · [`NodeFiles.layer`](/foldy/docs/reference/io/node/NodeFiles.layer.md)

## See also

- [Services and layers](/foldy/docs/layers.md)

[`NodeFiles.layer`](/foldy/docs/reference/io/node/NodeFiles.layer.md) · [`NodeFiles.layerFileSystem`](/foldy/docs/reference/io/node/NodeFiles.layerFileSystem.md) · [`NodeFiles.layerWriter`](/foldy/docs/reference/io/node/NodeFiles.layerWriter.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/node.ts#L9)
