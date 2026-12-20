# FileWriter.layer

`@foldy/io` · value

Build the standard file publication service from Effect’s `FileSystem` and `Path`. For Bun and Node.js, `NodeFiles.layerWriter` wires both dependencies.

```ts
import { FileWriter } from "@foldy/io"
```

```text
FileWriter.layer.pipe(Layer.provide(services))
```

## TypeScript

```ts
Layer.Layer<FileWriter, never, FileSystem.FileSystem | Path.Path>
```

### Other import paths

- `import { FileWriter } from "@foldy/io/files"` · `FileWriter.layer`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, FileSystem, Layer, Path, Stream } from "effect"
import { FileWriter } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const services = Layer.merge(Path.layer, NodeFiles.layerFileSystem)
const live = FileWriter.layer.pipe(Layer.provideMerge(services))
const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/status"
  const write = (value: string) => Stream.make(value).pipe(
    Stream.encodeText,
    Stream.run(FileWriter.sink({ path, mode: "replace" })),
  )
  yield* write("pending")
  yield* write("ready")
  return yield* fs.readFileString(path)
})
const run = demo.pipe(Effect.scoped, Effect.provide(live))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Expected output

```json
"ready"
```

## Behavior

Use `Layer.provide` when the consumer needs only the writer. Here `Layer.provideMerge` also keeps `FileSystem` available so the program can create a temporary directory and read the replacement file.

The built-in writer stages data beside the destination, then publishes with a hard link for `create` or a rename for `replace`. It removes the temporary directory on release. The filesystem must support the requested operation. A cleanup error can occur after publication, so check the destination before retrying.

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`FileWriter`](/foldy/docs/reference/io/FileWriter.md) · [`NodeFiles.layerWriter`](/foldy/docs/reference/io/node/NodeFiles.layerWriter.md) · [`FileWriterService`](/foldy/docs/reference/io/FileWriterService.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L62)
