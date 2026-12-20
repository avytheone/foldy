# StagedFile

`@foldy/io` · type

A temporary path for a native writer and a byte sink for a streaming writer. Pick one and finish writing before returning from `publish`. Neither may escape the callback.

```ts
import type { StagedFile } from "@foldy/io"
```

## TypeScript

```ts
interface StagedFile {
    readonly path: string;
    readonly sink: Sink.Sink<void, Uint8Array, never, WriteError>;
}
```

- [`StagedFile.path`](/foldy/docs/reference/io/StagedFile/#member-path) — Temporary path for a native writer. Use it only within the staging callback. `FileWriterService.publish` owns the final move.
- [`StagedFile.sink`](/foldy/docs/reference/io/StagedFile/#member-sink) — Byte sink for the same temporary file. Choose this or the native path as the writer for one staged result.

### Other import paths

- `import type { StagedFile } from "@foldy/io/files"` · `StagedFile`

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

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`FileWriterService`](/foldy/docs/reference/io/FileWriterService.md) · [`FileWriter.sink`](/foldy/docs/reference/io/FileWriter.sink.md) · [`WriteError`](/foldy/docs/reference/io/WriteError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L10)
