# Quality

`@foldy/quality` · namespace

Measure scalar columns, compare the results and decide which failures should stop the next step.

```ts
import { Quality } from "@foldy/quality"
```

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

## TypeScript

[`Quality.profile`](/foldy/docs/reference/quality/Quality.profile.md) · [`Quality.ColumnProfile`](/foldy/docs/reference/quality/Quality.ColumnProfile.md) · [`Quality.Profile`](/foldy/docs/reference/quality/Quality.Profile-type.md) · [`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md) · [`Quality.Check`](/foldy/docs/reference/quality/Quality.Check.md) · [`Quality.ColumnRules`](/foldy/docs/reference/quality/Quality.ColumnRules.md) · [`Quality.Rules`](/foldy/docs/reference/quality/Quality.Rules.md) · [`Quality.Report`](/foldy/docs/reference/quality/Quality.Report.md) · [`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md) · [`Quality.Difference`](/foldy/docs/reference/quality/Quality.Difference.md) · [`Quality.IncompatibleProfiles`](/foldy/docs/reference/quality/Quality.IncompatibleProfiles.md) · [`Quality.enforce`](/foldy/docs/reference/quality/Quality.enforce.md)

## See also

- [Data quality before loading a batch](/foldy/docs/quality.md)

[`Quality.profile`](/foldy/docs/reference/quality/Quality.profile.md) · [`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md) · [`Quality.diff`](/foldy/docs/reference/quality/Quality.diff.md) · [`Quality.enforce`](/foldy/docs/reference/quality/Quality.enforce.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/api.ts#L1)
