# Quality.Rules

`@foldy/quality` · type

Table and column constraints. The profile determines the available column names.

```ts
import type { Quality } from "@foldy/quality"
```

`Quality.Rules`

## TypeScript

```ts
interface Rules<K extends string = string> {
    readonly minRows?: number;
    readonly columns?: Readonly<Partial<Record<K, ColumnRules>>>;
}
```

- [`Quality.Rules.minRows`](/foldy/docs/reference/quality/Quality.Rules/#member-minRows) — Nonnegative safe integer. Omit to skip this check. Use 1 to reject an empty batch.
- [`Quality.Rules.columns`](/foldy/docs/reference/quality/Quality.Rules/#member-columns) — Use only measured column names. Omit to skip column checks.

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

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)

[`Quality.assess`](/foldy/docs/reference/quality/Quality.assess.md) · [`Quality.ColumnRules`](/foldy/docs/reference/quality/Quality.ColumnRules.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L9)
