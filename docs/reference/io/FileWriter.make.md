# FileWriter.make

`@foldy/io` · value

An Effect that obtains `FileSystem` and `Path` and constructs the standard writer. Use `yield* FileWriter.make` without parentheses. Actual file work starts with `publish`.

```ts
import { FileWriter } from "@foldy/io"
```

## TypeScript

```ts
Effect<FileWriterService, never, FileSystem | Path>
```

### Other import paths

- `import { FileWriter } from "@foldy/io/files"` · `FileWriter.make`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, FileSystem, Layer, Path, Stream } from "effect"
import { FileWriter } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const path = (yield* fs.makeTempDirectoryScoped()) + "/note"
  const base = yield* FileWriter.make
  let published = 0
  const writer = FileWriter.of({
    publish: (target, stage) => base.publish(target, stage).pipe(
      Effect.tap(() => Effect.sync(() => { published++ })),
    ),
  })
  const write = Stream.make("first").pipe(
    Stream.encodeText,
    Stream.run(FileWriter.sink({ path, mode: "create" })),
    Effect.provideService(FileWriter, writer),
  )
  yield* write
  const again = yield* Effect.flip(write)
  return { published, error: again._tag }
})
const services = Layer.merge(Path.layer, NodeFiles.layerFileSystem)
const run = demo.pipe(Effect.scoped, Effect.provide(services))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Expected output

```json
{"published":1,"error":"TargetExists"}
```

## Behavior

The wrapper counts successful calls to `publish`. Running the same Effect twice attempts two writes. The second fails with `TargetExists` in create mode, so the counter stays at one. Use the result of `Effect.flip` here only because the second attempt should fail.

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`FileWriter.of`](/foldy/docs/reference/io/FileWriter.of.md) · [`FileWriter.layer`](/foldy/docs/reference/io/FileWriter.layer.md) · [`FileWriterService`](/foldy/docs/reference/io/FileWriterService.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L61)
