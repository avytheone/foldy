# FileTarget

`@foldy/io` · type

A local `path` and a required publication `mode`. Use `"create"` to prevent overwrites or `"replace"` to allow them. No format is stored here.

```ts
import type { FileTarget } from "@foldy/io"
```

## TypeScript

```ts
type FileTarget = Pick<Frame.Target, "path" | "mode">;
```

```ts
path: string
mode: "replace" | "create"
```

- [`FileTarget.path`](/foldy/docs/reference/io/FileTarget/#member-path) — Local destination path as supplied by the caller. A relative path uses the working directory.
- [`FileTarget.mode`](/foldy/docs/reference/io/FileTarget/#member-mode) — `create` fails on an existing destination with `Frame.TargetExists`. `replace` allows replacement at publication.

### Other import paths

- `import type { FileTarget } from "@foldy/io/files"` · `FileTarget`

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

[`Frame.Target`](/foldy/docs/reference/frame/Frame.Target.md) · [`FileWriter.sink`](/foldy/docs/reference/io/FileWriter.sink.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L6)
