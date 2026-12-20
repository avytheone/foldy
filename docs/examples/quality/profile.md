# Can every SKU identify a row?

Four rows contain one missing SKU. The same known code occurs three times, so two occurrences are repeats.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/quality/examples/profile.ts
```

[quality/examples/profile.ts](https://github.com/avytheone/foldy/blob/main/packages/quality/examples/profile.ts)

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

A repeated value contributes one distinct value and one repeat for every occurrence after the first. Missing cells contribute to a separate count. This lets you accept an optional identifier while still requiring each supplied value to be unique.

[Data quality before loading a batch](/foldy/docs/quality.md)

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Quality.profile`](/foldy/docs/reference/quality/Quality.profile.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md) · [`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md)
