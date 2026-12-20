# Frame.TargetExists

`@foldy/frame` · class

A file already exists at `path` in create mode. Both `Frame.run` with a CSV or JSONL file sink and `Frame.write` with a Parquet target preserve the existing file.

```ts
import { Frame } from "@foldy/frame"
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

Choose a fresh name, or request replacement explicitly if overwriting is intended. A separate existence check cannot prevent concurrent writers from racing. The example attempts the same export twice in a temporary directory.

## TypeScript

```ts
new (args: { readonly path: string; }): TargetExists
```

```ts
message: string
_tag: "TargetExists"
path: string
```

- [`Frame.TargetExists._tag`](/foldy/docs/reference/frame/Frame.TargetExists/#member-_tag) — Discriminant for `Effect.catchTag`. Match the literal shown in the type.
- [`Frame.TargetExists.message`](/foldy/docs/reference/frame/Frame.TargetExists/#member-message) — Text for a diagnostic. Base program logic on the tag and any structured fields.
- [`Frame.TargetExists.path`](/foldy/docs/reference/frame/Frame.TargetExists/#member-path) — Requested destination path, including when a temporary file was in use.

### Other import paths

- `import type { TargetExists } from "@foldy/frame/adapter"` · `TargetExists`

## Troubleshooting

- [`Frame.TargetExists`](/foldy/docs/troubleshooting/#Frame.TargetExists) — Choose a new path or explicitly authorize replacement. A retry in create mode still conflicts.

## See also

- [Write CSV and JSONL](/foldy/docs/destinations.md)

[`Frame.write`](/foldy/docs/reference/frame/Frame.write.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md) · [`Parquet.target`](/foldy/docs/reference/io/Parquet.target.md) · [`Destination.csv`](/foldy/docs/reference/io/Destination.csv.md) · [`Destination.jsonl`](/foldy/docs/reference/io/Destination.jsonl.md) · [`WriteError`](/foldy/docs/reference/io/WriteError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/errors.ts#L16)
