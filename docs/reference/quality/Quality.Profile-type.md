# Quality.Profile

`@foldy/quality` · type

A measurement of the supplied query. Selected names remain available when the query returns zero rows.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Profile`

## TypeScript

```ts
interface Profile<K extends string = string> {
    readonly scope: "all";
    readonly missingPolicy: "nullish";
    readonly rows: number;
    readonly columns: Readonly<Record<K, ColumnProfile>>;
}
```

- [`Quality.Profile.scope`](/foldy/docs/reference/quality/Quality.Profile-type/#member-scope) — All rows returned by this query, including the effects of earlier filters and limits.
- [`Quality.Profile.missingPolicy`](/foldy/docs/reference/quality/Quality.Profile-type/#member-missingPolicy) — Count absent properties, `undefined` and `null` together. Zero, `false` and the empty string are known.
- [`Quality.Profile.rows`](/foldy/docs/reference/quality/Quality.Profile-type/#member-rows) — Total number of rows, including those with missing cells.
- [`Quality.Profile.columns`](/foldy/docs/reference/quality/Quality.Profile-type/#member-columns) — One measurement per selected name, even for empty inputs.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const input = Frame.fromRows([{ sku: "A", fee: 0 }, { sku: "A", fee: null }])
const measured = input.pipe(Quality.profile("sku", "fee"))
const profile: Quality.Profile<"sku" | "fee"> = await Effect.runPromise(measured.pipe(Effect.provide(Frame.local)))
const sku: Quality.ColumnProfile = profile.columns.sku
console.log(JSON.stringify({ sku, missingFees: profile.columns.fee.missing }))
```

Expected output

```json
{"sku":{"known":2,"missing":0,"missingRate":0,"distinctKnown":1,"duplicates":1},"missingFees":1}
```

## See also

- [Data quality before loading a batch](/foldy/docs/quality.md)

[`Quality.profile`](/foldy/docs/reference/quality/Quality.profile.md) · [`Quality.ColumnProfile`](/foldy/docs/reference/quality/Quality.ColumnProfile.md) · [`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/profile.ts#L13)
