# SourceError

`@foldy/io` · class

An option or file access failure. Match on `operation` and inspect `file` and the underlying `cause`.

```ts
import { SourceError } from "@foldy/io"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema, Stream } from "effect"
import { Frame } from "@foldy/frame"
import { Source, type SourceError } from "@foldy/io"

const data = Source.jsonl({ name: "rows", bytes: Stream.empty }, {
  schema: Schema.Struct({ n: Schema.Number }), maxRecordBytes: 0,
})
const read = Frame.collect(data).pipe(
  Effect.catchTag("SourceError", (e: SourceError) => Effect.succeed(e.operation)),
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
"options"
```

## Behavior

Check `options` for the path, delimiter and byte limit. Check `open` and `read` for file access. The type also admits `close`. A file finalizer defect can escape the typed channel. A caller-owned byte stream preserves its own errors.

## TypeScript

```ts
new (args: { readonly file: string; readonly operation: "options" | "open" | "read" | "close"; readonly cause: unknown; }): SourceError
```

```ts
message: string
cause: unknown
_tag: "SourceError"
file: string
operation: "read" | "options" | "open" | "close"
```

- [`SourceError._tag`](/foldy/docs/reference/io/SourceError/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`SourceError.message`](/foldy/docs/reference/io/SourceError/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.
- [`SourceError.cause`](/foldy/docs/reference/io/SourceError/#member-cause) — Original failure. Narrow this value before inspecting it. It may contain input data or local paths.
- [`SourceError.file`](/foldy/docs/reference/io/SourceError/#member-file) — Input path or stream name. Malformed input options can leave the label empty.
- [`SourceError.operation`](/foldy/docs/reference/io/SourceError/#member-operation) — The built-in reader reports `options`, `open` or `read`. Although `close` is in the type, a failure of its stream finalizer is a defect.

## Troubleshooting

- [`SourceError.options`](/foldy/docs/troubleshooting/#SourceError.options) — Check the local path or stream name, parser options and positive byte limit before changing a record.
- [`SourceError.open`](/foldy/docs/troubleshooting/#SourceError.open) — Verify that the path resolves from the process working directory and that the file is readable.
- [`SourceError.read`](/foldy/docs/troubleshooting/#SourceError.read) — Inspect the underlying file error. An interrupted read may follow a valid prefix. An application-supplied byte stream keeps its own errors.
- [`SourceError.close`](/foldy/docs/troubleshooting/#SourceError.close) — This operation exists in the type. The current path reader maps stream failures to `open` or `read`. Inspect the Effect cause for a failed finalizer.

## See also

- [Read JSON Lines](/foldy/docs/io.md)

[`RecordError`](/foldy/docs/reference/io/RecordError.md) · [`Source.csv`](/foldy/docs/reference/io/Source.csv.md) · [`Source.jsonl`](/foldy/docs/reference/io/Source.jsonl.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/errors.ts#L11)
