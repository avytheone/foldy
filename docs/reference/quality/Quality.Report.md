# Quality.Report

`@foldy/quality` · type

All checks and the subset that failed. A report contains counts and limits without source values.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Report`

## TypeScript

```ts
interface Report<K extends string = string> {
    readonly passed: boolean;
    readonly checks: ReadonlyArray<Check<K>>;
    readonly violations: ReadonlyArray<Check<K> & {
        readonly status: "fail";
    }>;
}
```

- [`Quality.Report.passed`](/foldy/docs/reference/quality/Quality.Report/#member-passed) — True when there are no violations. An unevaluable rate alone does not block a batch.
- [`Quality.Report.checks`](/foldy/docs/reference/quality/Quality.Report/#member-checks) — Every enabled check in deterministic order, including rates with no denominator.
- [`Quality.Report.violations`](/foldy/docs/reference/quality/Quality.Report/#member-violations) — Only checks with `fail` status, in the same order.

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

[`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md) · [`Quality.Check`](/foldy/docs/reference/quality/Quality.Check.md) · [`Quality.enforce`](/foldy/docs/reference/quality/Quality.enforce.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L22)
