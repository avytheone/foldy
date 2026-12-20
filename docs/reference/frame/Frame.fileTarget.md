# Frame.fileTarget

`@foldy/frame` · function

Build a frozen file target with a format name, path and publication mode. For Parquet use the specialized `Parquet.target`.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.fileTarget("parquet", "result.parquet")
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"

const target: Frame.Target = Frame.fileTarget("parquet", "out.parquet")
console.log(JSON.stringify(target))
```

Expected output

```json
{"kind":"file","format":"parquet","path":"out.parquet","mode":"create"}
```

## Behavior

The default `"create"` rejects an existing path with `Frame.TargetExists`. Pass `mode: "replace"` only to replace an existing file intentionally. Describing a target does no I/O.

The executor must support both the plan and the target. For a Parquet write provide `Polars.layer`. The read-only layer reports `Frame.ExportDenied`. `Frame.local` has no native writer. For CSV or JSON Lines use `Frame.run` with a destination sink.

## TypeScript

```ts
(format: string, path: string, options?: { readonly mode?: Target["mode"]; }): Target
```

### Other import paths

- `import type { fileTarget } from "@foldy/frame/adapter"` · `typeof fileTarget`

## See also

- [Plan a Parquet query](/foldy/docs/parquet.md)

[`Frame.Target`](/foldy/docs/reference/frame/Frame.Target.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/target.ts#L10)
