# `@foldy/quality`

Decide whether a batch is ready to load. Measure missing and repeated values in a Foldy query, compare two profiles and apply your own acceptance rules.

[Data quality](https://avytheone.github.io/foldy/docs/quality/) · [Examples](https://avytheone.github.io/foldy/docs/examples/?pkg=quality&format=repo) · [API](https://avytheone.github.io/foldy/docs/reference/#quality) · [npm](https://www.npmjs.com/package/@foldy/quality) · [На русском](README.ru.md)

**Experimental public preview. Breaking changes are possible before 1.0.** [Release notes](https://github.com/avytheone/foldy/blob/v0.1.0/releases/0.1.0.md)

## Install

```sh
npm install --save-exact effect@4.2.1 @foldy/frame@0.1.0 @foldy/quality@0.1.0
```

Use the same version for all Foldy packages in a project.

Save the program below as `main.ts` in an ESM project and run `node main.ts` on Node.js 24 or `bun main.ts`.

## Can every SKU identify a row?

A supplier sends four rows. Each row needs its own SKU. How many codes are missing and how many repeat a known code?

![Of four rows, three contain A and one is missing. One distinct code leaves two repeats.](docs/example.svg)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const rows = Frame.fromRows([{ sku: "A" }, { sku: "A" }, { sku: "A" }, { sku: null }])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("sku"), Effect.provide(Frame.local)))
const report = Quality.assess(profile, {
  minRows: 1,
  columns: { sku: { required: true, unique: true } },
})
console.log(JSON.stringify({ rows: profile.rows, ...profile.columns.sku, passed: report.passed }))
```

```json
{"rows":4,"known":3,"missing":1,"missingRate":0.25,"distinctKnown":1,"duplicates":2,"passed":false}
```

The first A counts once. The next two are repeats. The empty cell breaks a separate rule, `required`. Inspect `report.violations` to see both failures. [`Quality.enforce(report)`](https://avytheone.github.io/foldy/docs/reference/quality/Quality.enforce/) turns them into a typed `QualityRejected` when the next step must stop.

## What does a check cost?

[`Quality.profile`](https://avytheone.github.io/foldy/docs/reference/quality/Quality.profile/) requests one summary and collects one row. Counting distinct values exactly takes memory proportional to the number of distinct known values. `assess`, `diff` and `enforce` use the results without reading the data again.

For a comparison across two transformations, choose whether to [share a snapshot](https://avytheone.github.io/foldy/docs/streams-and-snapshots/). A local snapshot holds the input in memory. This package needs only `@foldy/frame` and `effect` at runtime.

## Run from source

[Clone the repository](https://avytheone.github.io/foldy/docs/start/) and run `bun install --frozen-lockfile` at its root. The second command [checks a five-row catalog](https://avytheone.github.io/foldy/docs/catalog-quality/), lists conflicting row IDs and refuses the load.

```sh
bun packages/quality/examples/profile.ts
bun packages/quality/examples/catalog.ts
bun packages/quality/examples/prices-at-sale.ts
```

The [price lookup](https://avytheone.github.io/foldy/docs/prices-at-sale/) leaves two sales unpriced. The application requires a match using `Quality.assess`.

[Foldy](https://github.com/avytheone/foldy) · [MIT](https://github.com/avytheone/foldy/blob/main/LICENSE)
