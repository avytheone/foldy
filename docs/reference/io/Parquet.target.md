# Parquet.target

`@foldy/io` · function

Describe a Parquet output for `Frame.write`. Creating the target does not touch the file.

```ts
import { Parquet } from "@foldy/io"
```

```text
Parquet.target("out.parquet")
Parquet.target("out.parquet", { mode: "replace" })
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

const dir = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const input = join(dir, "in.parquet")
  const output = join(dir, "out.parquet")
  pl.DataFrame({ name: ["Ada"] }).writeParquet(input)
  const scan = (path: string) =>
    Parquet.scan<{ name: string }>(path, { name: true })
  const write = Frame.write(scan(input), Parquet.target(output))
  const test = Effect.gen(function* () {
    yield* write
    const rows = yield* Frame.collect(scan(output))
    const collision = yield* Effect.flip(write)
    return { rows, secondWrite: collision instanceof Frame.TargetExists && collision._tag }
  })
  const result = await Effect.runPromise(test.pipe(Effect.provide(Polars.layer)))
  console.log(JSON.stringify(result))
} finally {
  await rm(dir, { recursive: true })
}
```

Expected output

```json
{"rows":[{"name":"Ada"}],"secondWrite":"TargetExists"}
```

## Behavior

With the default `"create"` mode an existing destination gives `Frame.TargetExists`. `"replace"` authorizes overwriting at publication. The parent directory must exist. Provide `Polars.layer` or a native executor with a compatible file writer. A read-only layer refuses the export.

## TypeScript

```ts
(path: string, options?: { readonly mode?: Frame.Target["mode"]; }): Frame.Target
```

### Other import paths

- `import { Parquet } from "@foldy/io/files"` · `Parquet.target`

## See also

- [Plan a Parquet query](/foldy/docs/parquet.md)

- [Plan a Parquet report](/foldy/docs/examples/io/parquet.md)
- [Save totals inside Polars](/foldy/docs/examples/polars/write-parquet.md)

[`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Frame.Target`](/foldy/docs/reference/frame/Frame.Target.md) · [`Polars.layer`](/foldy/docs/reference/polars/Polars.layer.md) · [`Frame.TargetExists`](/foldy/docs/reference/frame/Frame.TargetExists.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/io/src/files.ts#L17)
