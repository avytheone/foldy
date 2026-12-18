# `@foldy/polars`

[Guide](https://avytheone.github.io/foldy/docs/polars/) · [Large inputs](https://avytheone.github.io/foldy/docs/large-inputs/) · [API](https://avytheone.github.io/foldy/docs/reference/#polars) · [Examples](https://avytheone.github.io/foldy/docs/examples/) · [На русском](README.ru.md)

Run Foldy queries against local Parquet files with the native Polars driver. Start with a read-only executor to return a small result to TypeScript.

## Preview a trusted file

```ts
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

type Sale = { title: string; units: number }

export const preview = (path: string) =>
  Parquet.scan<Sale>(path, { title: true, units: true }).pipe(
    Frame.where($ => $.units.gt(0)),
    Frame.orderBy($ => [$.title.asc(), $.units.desc()]),
    Frame.preview({ rows: 10 }),
    Effect.provide(Polars.layerReadOnly),
  )

const folder = await mkdtemp(join(tmpdir(), "foldy-"))
try {
  const path = join(folder, "sales.parquet")
  pl.DataFrame({
    title: ["Relay", "Orbit", "Relay", "Mono"],
    units: [2, 2, 1, 0],
  }).withColumns(pl.col("units").cast(pl.Float64)).writeParquet(path)
  console.log(JSON.stringify(await Effect.runPromise(preview(path))))
} finally {
  await rm(folder, { recursive: true })
}
```

```json
[{"title":"Orbit","units":2},{"title":"Relay","units":2},{"title":"Relay","units":1}]
```

The declaration must match the file, including its nulls and numeric types. The executor checks supported operations. It does not decode each row against a schema.

Use `Polars.layer` and `Frame.write(Parquet.target(path))` for native output. The driver loads when you build a layer. The [runnable example](https://avytheone.github.io/foldy/docs/examples/polars/parquet-report/) creates and cleans up its own Parquet file.

[Supported operations and 64-bit IDs](https://avytheone.github.io/foldy/docs/polars/) · [Write totals to Parquet](https://avytheone.github.io/foldy/docs/examples/polars/write-parquet/)

## Run from source

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

[Set up the workspace](https://avytheone.github.io/foldy/docs/start/) and run this command from its root.

```sh
bun packages/polars/examples/parquet-report.ts
```

[Foldy on GitHub](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
