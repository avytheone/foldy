# FileError

`@foldy/io` · type

Failures from the file publication mechanism. Failures from the caller’s staging function can be present in addition to this union.

```ts
import type { FileError } from "@foldy/io"
```

## TypeScript

```ts
type FileError = Frame.InvalidPlan | Frame.TargetExists | WriteError;
```

```ts
message: string
_tag: "InvalidPlan" | "TargetExists" | "WriteError"
```

- [`FileError._tag`](/foldy/docs/reference/io/FileError/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`FileError.message`](/foldy/docs/reference/io/FileError/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.

### Other import paths

- `import type { FileError } from "@foldy/io/files"` · `FileError`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, FileSystem, Stream } from "effect"
import { FileWriter, WriteError, type FileError } from "@foldy/io"
import { NodeFiles } from "@foldy/io/node"

const demo = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem
  const dir = yield* fs.makeTempDirectoryScoped()
  const file = FileWriter.sink({ path: dir + "/absent/a", mode: "create" })
  const error: FileError = yield* Effect.flip(Stream.run(Stream.empty, file))
  return error instanceof WriteError ? error.operation : error._tag
})
const run = demo.pipe(Effect.scoped, Effect.provide(NodeFiles.layer))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Expected output

```json
"stage"
```

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`Frame.InvalidPlan`](/foldy/docs/reference/frame/Frame.InvalidPlan.md) · [`Frame.TargetExists`](/foldy/docs/reference/frame/Frame.TargetExists.md) · [`WriteError`](/foldy/docs/reference/io/WriteError.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/file-writer.ts#L7)
