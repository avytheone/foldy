# WriteError

`@foldy/io` · class

A filesystem failure while staging, writing, publishing or cleaning up. Inspect `file`, `operation` and `cause`.

```ts
import { WriteError } from "@foldy/io"
```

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

## Behavior

For `stage`, check the parent directory and permissions. For `write` check the storage path. For `publish` check rename or link support. A schema encoding failure is a `RecordError`. A create collision is a `Frame.TargetExists`.

The built-in writer stages data beside the destination, then publishes with a hard link for `create` or a rename for `replace`. It removes the temporary directory on release. The filesystem must support the requested operation. A cleanup error can occur after publication, so check the destination before retrying.

## TypeScript

```ts
new (args: { readonly file: string; readonly operation: "stage" | "write" | "publish" | "cleanup"; readonly cause: unknown; }): WriteError
```

```ts
message: string
cause: unknown
_tag: "WriteError"
file: string
operation: "write" | "stage" | "publish" | "cleanup"
```

- [`WriteError._tag`](/foldy/docs/reference/io/WriteError/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`WriteError.message`](/foldy/docs/reference/io/WriteError/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.
- [`WriteError.cause`](/foldy/docs/reference/io/WriteError/#member-cause) — Original failure. Narrow this value before inspecting it. It may contain input data or local paths.
- [`WriteError.file`](/foldy/docs/reference/io/WriteError/#member-file) — Requested destination path, including when a temporary file was in use.
- [`WriteError.operation`](/foldy/docs/reference/io/WriteError/#member-operation) — Distinguish staging, writing, publication and cleanup. After `WriteError.cleanup` the new file may already be visible. Check it before retrying.

## Troubleshooting

- [`WriteError.stage`](/foldy/docs/troubleshooting/#WriteError.stage) — Make sure the parent directory exists and the writer can create a temporary directory, inspect the staged file and restrict its permissions.
- [`WriteError.write`](/foldy/docs/troubleshooting/#WriteError.write) — Check the staged file sink, available space and quota. A row encoding failure has its own `RecordError`.
- [`WriteError.publish`](/foldy/docs/troubleshooting/#WriteError.publish) — Check directory permissions and support for hard links in create mode or rename in replace mode. A name already taken in create mode gives `Frame.TargetExists`.
- [`WriteError.cleanup`](/foldy/docs/troubleshooting/#WriteError.cleanup) — Verify the destination first. The writer may have committed the file before failing to remove the temporary directory.

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`FileError`](/foldy/docs/reference/io/FileError.md) · [`FileWriter`](/foldy/docs/reference/io/FileWriter.md) · [`RecordError`](/foldy/docs/reference/io/RecordError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/errors.ts#L32)
