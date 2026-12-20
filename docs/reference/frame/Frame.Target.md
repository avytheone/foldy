# Frame.Target

`@foldy/frame` · type

The destination description passed to an executor’s native write operation. The only target kind is currently `"file"`.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Target`

## TypeScript

```ts
interface Target {
    readonly kind: "file";
    readonly format: string;
    readonly path: string;
    readonly mode: "create" | "replace";
}
```

- [`Frame.Target.path`](/foldy/docs/reference/frame/Frame.Target/#member-path) — Local destination path as supplied by the caller. A relative path uses the working directory.
- [`Frame.Target.mode`](/foldy/docs/reference/frame/Frame.Target/#member-mode) — `create` fails on an existing destination with `Frame.TargetExists`. `replace` allows replacement at publication.
- [`Frame.Target.kind`](/foldy/docs/reference/frame/Frame.Target/#member-kind) — A native file target used with `Frame.write`.
- [`Frame.Target.format`](/foldy/docs/reference/frame/Frame.Target/#member-format) — Format identifier interpreted by the executor. `Parquet.target` supplies one for Parquet.

### Other import paths

- `import type { Target } from "@foldy/frame/adapter"` · `Target`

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

## See also

- [Plan a Parquet query](/foldy/docs/parquet.md)

[`Frame.fileTarget`](/foldy/docs/reference/frame/Frame.fileTarget.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`Frame.write`](/foldy/docs/reference/frame/Frame.write.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/target.ts#L2)
