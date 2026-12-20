# Quality.ColumnProfile

`@foldy/quality` · type

Five measures for one column. A difference uses the same keys for signed changes.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.ColumnProfile`

## TypeScript

```ts
interface ColumnProfile {
    readonly known: number;
    readonly missing: number;
    readonly missingRate: number | null;
    readonly distinctKnown: number;
    readonly duplicates: number;
}
```

- [`Quality.ColumnProfile.known`](/foldy/docs/reference/quality/Quality.ColumnProfile/#member-known) — Number of cells with a supplied value, counting repeats.
- [`Quality.ColumnProfile.missing`](/foldy/docs/reference/quality/Quality.ColumnProfile/#member-missing) — Row count minus the known count.
- [`Quality.ColumnProfile.missingRate`](/foldy/docs/reference/quality/Quality.ColumnProfile/#member-missingRate) — Missing cells divided by all rows, in [0, 1]. Zero rows give `null`.
- [`Quality.ColumnProfile.distinctKnown`](/foldy/docs/reference/quality/Quality.ColumnProfile/#member-distinctKnown) — Number of different supplied values. A column with only missing cells has zero.
- [`Quality.ColumnProfile.duplicates`](/foldy/docs/reference/quality/Quality.ColumnProfile/#member-duplicates) — Known count minus distinct known count. Three copies of one value give two repeats.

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

[`Quality.Profile`](/foldy/docs/reference/quality/Quality.Profile-type.md) · [`Quality.Difference`](/foldy/docs/reference/quality/Quality.Difference.md) · [`Frame.nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/profile.ts#L5)
