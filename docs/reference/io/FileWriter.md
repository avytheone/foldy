# FileWriter

`@foldy/io` · class

Effect service for publishing a staged file. Request it from `@foldy/io` or `@foldy/io/files`.

```ts
import { FileWriter } from "@foldy/io"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, FileSystem, Stream } from "effect"
import { FileWriter, type FileWriterService, type StagedFile } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/note"
  const writer: FileWriterService = yield* FileWriter
  yield* writer.publish({ path, mode: "create" }, (file: StagedFile) =>
    Stream.make("done").pipe(Stream.encodeText, Stream.run(file.sink)))
  return yield* fs.readFileString(path)
})
const run = demo.pipe(Effect.scoped, Effect.provide(NodeFiles.layer))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Expected output

```json
"done"
```

## Behavior

The built-in writer stages data beside the destination, then publishes with a hard link for `create` or a rename for `replace`. It removes the temporary directory on release. The filesystem must support the requested operation. A cleanup error can occur after publication, so check the destination before retrying.

## TypeScript

Effect service key. Use `yield* FileWriter` inside `Effect.gen`.

### Other import paths

- `import { FileWriter } from "@foldy/io/files"` · `FileWriter`

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`FileWriterService`](/foldy/docs/reference/io/FileWriterService.md) · [`FileWriter.layer`](/foldy/docs/reference/io/FileWriter.layer.md) · [`FileWriter.sink`](/foldy/docs/reference/io/FileWriter.sink.md) · [`FileWriter.make`](/foldy/docs/reference/io/FileWriter.make.md) · [`FileWriter.of`](/foldy/docs/reference/io/FileWriter.of.md) · [`NodeFiles.layerWriter`](/foldy/docs/reference/io/node/NodeFiles.layerWriter.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L61)
