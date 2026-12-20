# NodeFiles.layerFileSystem

`@foldy/io/node` · value

Supply Effect’s `FileSystem` for path-based input. Merge with `Frame.local` to read CSV and JSON Lines. The layer does not supply `FileWriter`.

```ts
import { NodeFiles } from "@foldy/io/node"
```

## TypeScript

```ts
Layer.Layer<FileSystem, never, never>
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, FileSystem, Layer, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Source } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/input.csv"
  yield* fs.writeFileString(path, "n\n2\n")
  const schema = Schema.Struct({ n: Schema.NumberFromString })
  return yield* Frame.collect(Source.csv(path, { schema }))
})
const live = Layer.merge(Frame.local, NodeFiles.layerFileSystem)
const result = await Effect.runPromise(demo.pipe(
  Effect.scoped, Effect.provide(live),
))
console.log(JSON.stringify(result))
```

Expected output

```json
[{"n":2}]
```

## See also

- [Read a CSV file](/foldy/docs/csv.md)

- [Locate a broken line](/foldy/docs/examples/io/jsonl-report.md)
- [Read the distributor’s CSV](/foldy/docs/examples/io/csv-report.md)
- [Move the report to Parquet](/foldy/docs/examples/polars/parquet-report.md)

[`NodeFiles.layer`](/foldy/docs/reference/io/node/NodeFiles.layer.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/node.ts#L11)
