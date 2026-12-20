# Quality.Check

`@foldy/quality` · type

One evaluated rule. A rate with no denominator has an explicit `no-data` status.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Check`

## TypeScript

```ts
type Check<K extends string = string> = {
    readonly expected: number;
} & (({
    readonly status: "pass" | "fail";
    readonly actual: number;
} & ({
    readonly rule: "minRows";
    readonly column?: never;
} | {
    readonly rule: "required" | "unique" | "maxMissingRate";
    readonly column: K;
})) | {
    readonly status: "no-data";
    readonly rule: "maxMissingRate";
    readonly column: K;
    readonly actual: null;
});
```

- [`Quality.Check.rule`](/foldy/docs/reference/quality/Quality.Check/#member-rule) — Stable rule code matching the configured option.
- [`Quality.Check.status`](/foldy/docs/reference/quality/Quality.Check/#member-status) — A pass or failure, or `no-data` for a missing rate with zero rows.
- [`Quality.Check.column`](/foldy/docs/reference/quality/Quality.Check/#member-column) — The measured name. Absent for the table-wide `minRows` rule.
- [`Quality.Check.actual`](/foldy/docs/reference/quality/Quality.Check/#member-actual) — Row count, missing count, repeat count or missing fraction, respectively. A rate with no rows is `null`.
- [`Quality.Check.expected`](/foldy/docs/reference/quality/Quality.Check/#member-expected) — Inclusive minimum row count or maximum missing fraction. Required and unique each allow zero exceptions.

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

[`Quality.Report`](/foldy/docs/reference/quality/Quality.Report.md) · [`Quality.ColumnRules`](/foldy/docs/reference/quality/Quality.ColumnRules.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L14)
