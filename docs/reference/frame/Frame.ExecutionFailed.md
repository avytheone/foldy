# Frame.ExecutionFailed

`@foldy/frame` · class

A backend or driver failed. Inspect the original `cause` in a trusted diagnostic context.

```ts
import { Frame } from "@foldy/frame"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"

const path = "package.json" // JSON ≠ Parquet
const file = Parquet.scan<{ x: number }>(path, { x: true })
const failure = Frame.collect(file).pipe(
  Effect.flip, Effect.provide(Polars.layerReadOnly),
)
const error = await Effect.runPromise(failure)
console.log(JSON.stringify(error instanceof Frame.ExecutionFailed && error._tag))
```

Expected output

```json
"ExecutionFailed"
```

## Behavior

The Polars driver can fail to load when building the layer. A missing or unreadable Parquet file can fail later at execution. The example deliberately reads a JSON file as Parquet. Check the path, file format and driver availability before deciding whether to retry.

## TypeScript

```ts
new (args: { readonly cause: unknown; }): ExecutionFailed
```

```ts
message: string
cause: unknown
_tag: "ExecutionFailed"
```

- [`Frame.ExecutionFailed._tag`](/foldy/docs/reference/frame/Frame.ExecutionFailed/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`Frame.ExecutionFailed.message`](/foldy/docs/reference/frame/Frame.ExecutionFailed/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.
- [`Frame.ExecutionFailed.cause`](/foldy/docs/reference/frame/Frame.ExecutionFailed/#member-cause) — Original failure. Narrow this value before inspecting it. It may contain input data or local paths.

### Other import paths

- `import type { ExecutionFailed } from "@foldy/frame/adapter"` · `ExecutionFailed`

## Troubleshooting

- [`Frame.ExecutionFailed`](/foldy/docs/troubleshooting/#Frame.ExecutionFailed) — Inspect `cause` in a trusted diagnostic context. Verify the file format and backend installation.

## See also

- [Polars and Parquet](/foldy/docs/polars.md)

[`Frame.check`](/foldy/docs/reference/frame/Frame.check.md) · [`Frame.Failure`](/foldy/docs/reference/frame/Frame.Failure.md) · [`SourceError`](/foldy/docs/reference/io/SourceError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L24)
