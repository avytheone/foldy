# Quality.assess

`@foldy/quality` · function

Check rules against a profile in memory. Get all violations without executing the query again.

```ts
import { Quality } from "@foldy/quality"
```

```text
Quality.assess(profile, { minRows: 1, columns: { sku: { unique: true } } })
```

Result `Quality.Report`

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

## Behavior

Check `minRows` first, then column names in ascending string order. Each column runs `required`, `unique` and `maxMissingRate` in that order when enabled. Every bound is inclusive.

Invalid rule names and unmeasured columns throw `TypeError` synchronously. Invalid bounds throw `RangeError`. A valid rule that fails appears in the report.

## TypeScript

```ts
<K extends string, const C extends string = never>(profile: Profile<K>, rules: Rules<NoInfer<K>> & Rules<C> & ([C] extends [NoInfer<K>] ? unknown : never)): Report<K>
```

## See also

- [Data quality before loading a batch](/foldy/docs/quality.md)

- [Can every SKU identify a row?](/foldy/docs/examples/quality/profile.md)
- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)

[`Quality.Rules`](/foldy/docs/reference/quality/Quality.Rules.md) · [`Quality.Report`](/foldy/docs/reference/quality/Quality.Report.md) · [`Quality.Check`](/foldy/docs/reference/quality/Quality.Check.md) · [`Quality.enforce`](/foldy/docs/reference/quality/Quality.enforce.md) · [`Quality.Profile`](/foldy/docs/reference/quality/Quality.Profile-type.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/assess.ts#L65)
