# FileWriterService

`@foldy/io` · type

Implement `publish(target, stage)` to make staged data visible only after a successful callback. Preserve the callback result, errors and required services.

```ts
import type { FileWriterService } from "@foldy/io"
```

## TypeScript

```ts
interface FileWriterService {
    readonly publish: <A, E, R>(target: FileTarget, stage: (file: StagedFile) => Effect.Effect<A, E, R>) => Effect.Effect<A, E | FileError, R>;
}
```

- [`FileWriterService.publish`](/foldy/docs/reference/io/FileWriterService/#member-publish) — Write through the supplied `StagedFile` and return the callback’s result after publication. A cleanup error may arrive after the file became visible. Check the target before retrying.

### Other import paths

- `import type { FileWriterService } from "@foldy/io/files"` · `FileWriterService`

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

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`FileWriter`](/foldy/docs/reference/io/FileWriter.md) · [`StagedFile`](/foldy/docs/reference/io/StagedFile.md) · [`FileTarget`](/foldy/docs/reference/io/FileTarget.md) · [`FileError`](/foldy/docs/reference/io/FileError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L15)
