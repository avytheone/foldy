# FileWriter.sink

`@foldy/io` · function

Consume a byte stream into a staged file, close it and publish it. Provide `FileWriter`. The sink returns void.

```ts
import { FileWriter } from "@foldy/io"
```

```text
FileWriter.sink({ path, mode: "create" })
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

## Behavior

Pass both a local path and an explicit mode. An empty stream can produce an empty file. Invalid options give `Frame.InvalidPlan`, collisions in create mode give `Frame.TargetExists`, and filesystem failures give `WriteError`.

The built-in writer stages data beside the destination, then publishes with a hard link for `create` or a rename for `replace`. It removes the temporary directory on release. The filesystem must support the requested operation. A cleanup error can occur after publication, so check the destination before retrying.

## TypeScript

```ts
({ path, mode }: FileTarget): Sink.Sink<void, Uint8Array, never, FileError, FileWriter>
```

### Other import paths

- `import { FileWriter } from "@foldy/io/files"` · `FileWriter.sink`

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`FileWriter.layer`](/foldy/docs/reference/io/FileWriter.layer.md) · [`FileTarget`](/foldy/docs/reference/io/FileTarget.md) · [`FileError`](/foldy/docs/reference/io/FileError.md) · [`FileWriter`](/foldy/docs/reference/io/FileWriter.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L65)
