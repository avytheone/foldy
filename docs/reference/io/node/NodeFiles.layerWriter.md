# NodeFiles.layerWriter

`@foldy/io/node` · value

Supply `FileWriter` with its dependencies kept private. Pair with `Frame.local` to write a file from a local frame. Path-based reads still need a separate file system.

```ts
import { NodeFiles } from "@foldy/io/node"
```

## TypeScript

```ts
Layer.Layer<FileWriter, never, never>
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Stream } from "effect"
import { FileWriter, type FileTarget } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const file: FileTarget = { path: join(dir, "text"), mode: "create" }
  const write = Stream.make("hello").pipe(
    Stream.encodeText,
    Stream.run(FileWriter.sink(file)),
    Effect.provide(NodeFiles.layerWriter),
  )
  await Effect.runPromise(write)
  console.log(JSON.stringify(await readFile(file.path, "utf8")))
} finally {
  await rm(dir, { recursive: true })
}
```

Expected output

```json
"hello"
```

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`NodeFiles.layer`](/foldy/docs/reference/io/node/NodeFiles.layer.md) · [`FileWriter.layer`](/foldy/docs/reference/io/FileWriter.layer.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`FileWriter`](/foldy/docs/reference/io/FileWriter.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/node.ts#L13)
