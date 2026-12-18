# `@foldy/polars`

Run Foldy queries over local Parquet files with the native Polars engine. Let Polars filter, project and aggregate the data. Bring a small result back to TypeScript, or write a new Parquet file directly.

[Supported operations](https://avytheone.github.io/foldy/docs/polars/) · [Large inputs](https://avytheone.github.io/foldy/docs/large-inputs/) · [Examples](https://avytheone.github.io/foldy/docs/examples/?pkg=polars&format=repo) · [API](https://avytheone.github.io/foldy/docs/reference/#polars) · [На русском](README.ru.md)

## Count receipts in an archive

This program requires a `nodejs-polars` binary for your platform. The first three statements after the imports build a disposable Parquet fixture. For your own file, start at `Parquet.scan` with a path and columns you have checked.

![Three receipts become two result rows. Two receipts mention Relay and one mentions Orbit.](docs/example.svg)

```ts
import { mkdtempDisposable } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Parquet } from "@foldy/io"
import { Polars } from "@foldy/polars"
import pl from "nodejs-polars"

await using dir = await mkdtempDisposable(join(tmpdir(), "foldy-"))
const path = join(dir.path, "sales.parquet")
pl.DataFrame({ title: ["Relay", "Orbit", "Relay"] }).writeParquet(path)

const report = Parquet.scan<{ title: string }>(path, { title: true }).pipe(
  Frame.groupBy($ => ({ title: $.title })),
  Frame.summarize(() => ({ receipts: Frame.count() })),
  Frame.orderBy($ => [$.receipts.desc(), $.title.asc()]),
  Frame.collect({ maxRows: 10 }),
  Effect.provide(Polars.layerReadOnly),
)

console.log(JSON.stringify(await Effect.runPromise(report)))
```

```json
[
  {"title":"Relay","receipts":2},
  {"title":"Orbit","receipts":1}
]
```

**The limit applies to groups.** Eleven distinct titles would fail this read. Eleven million receipts for the same two titles would still give two result rows. The limit alone gives no bound on the work or memory inside Polars.

## Choose the executor

- [`Polars.layerReadOnly`](https://avytheone.github.io/foldy/docs/reference/polars/Polars.layerReadOnly/) allows reads. The example uses `nodejs-polars` separately to create the input file.
- [`Polars.layer`](https://avytheone.github.io/foldy/docs/reference/polars/Polars.layer/) also enables [native output](https://avytheone.github.io/foldy/docs/examples/polars/write-parquet/) with `Frame.write(Parquet.target(path))`.
- [`Frame.check`](https://avytheone.github.io/foldy/docs/reference/frame/Frame.check/) checks whether the executor supports the plan. [`Parquet.scan`](https://avytheone.github.io/foldy/docs/reference/io/Parquet.scan/) trusts the declared types. Verify nullability and keep large 64-bit identifiers out of lossy `number` conversions.

## Run from source

All Foldy libraries share one version. We use `0.0.*` for local builds. The first npm release will be `0.1.0`.

[Clone the repository](https://avytheone.github.io/foldy/docs/start/) and run `bun install --frozen-lockfile` at its root. Save the snippet there as `main.ts` and run `bun main.ts`.

The next example [compares a local query and a native one](https://avytheone.github.io/foldy/docs/examples/polars/parquet-report/) by summing units sold from a four-row archive.

```sh
bun packages/polars/examples/parquet-report.ts
```

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
