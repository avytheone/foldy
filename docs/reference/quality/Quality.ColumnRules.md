# Quality.ColumnRules

`@foldy/quality` · type

Independent limits for one measured column. Omit a rule to skip it.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.ColumnRules`

## TypeScript

```ts
interface ColumnRules {
    readonly required?: boolean;
    readonly unique?: boolean;
    readonly maxMissingRate?: number;
}
```

- [`Quality.ColumnRules.required`](/foldy/docs/reference/quality/Quality.ColumnRules/#member-required) — Require a known value in every row. Default `false`.
- [`Quality.ColumnRules.unique`](/foldy/docs/reference/quality/Quality.ColumnRules/#member-unique) — Reject repeats among known values. Missing cells do not participate. Default `false`.
- [`Quality.ColumnRules.maxMissingRate`](/foldy/docs/reference/quality/Quality.ColumnRules/#member-maxMissingRate) — Inclusive upper bound in [0, 1]. With zero rows the status is `no-data`. Omit to skip.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality } from "@foldy/quality"

const rows = Frame.fromRows<{ code: string }>([])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("code"), Effect.provide(Frame.local)))
const code: Quality.ColumnRules = { maxMissingRate: 0.1 }
const rules: Quality.Rules<"code"> = { minRows: 1, columns: { code } }
const report: Quality.Report<"code"> = Quality.assess(profile, rules)
const checks: readonly Quality.Check<"code">[] = report.checks
console.log(JSON.stringify({ passed: report.passed, checks }))
```

Expected output

```json
{"passed":false,"checks":[{"rule":"minRows","status":"fail","actual":0,"expected":1},{"rule":"maxMissingRate","column":"code","status":"no-data","actual":null,"expected":0.1}]}
```

## See also

- [Data quality before loading a batch](/foldy/docs/quality.md)

[`Quality.Rules`](/foldy/docs/reference/quality/Quality.Rules.md) · [`Quality.Check`](/foldy/docs/reference/quality/Quality.Check.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L3)
