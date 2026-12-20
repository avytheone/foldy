# QualityRejected

`@foldy/quality` · class

The application explicitly refused a measured result. The original report is attached.

```ts
import { QualityRejected } from "@foldy/quality"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import { Quality, QualityRejected } from "@foldy/quality"

const rows = Frame.fromRows([{ id: 1 }, { id: 1 }])
const profile = await Effect.runPromise(rows.pipe(Quality.profile("id"), Effect.provide(Frame.local)))
const report = Quality.assess(profile, { columns: { id: { unique: true } } })
const error: QualityRejected<"id"> = await Effect.runPromise(Effect.flip(Quality.enforce(report)))
console.log(JSON.stringify({ tag: error._tag, violations: error.report.violations }))
```

Expected output

```json
{"tag":"QualityRejected","violations":[{"rule":"unique","column":"id","status":"fail","actual":1,"expected":0}]}
```

## TypeScript

```ts
new <K extends string = string>(args: { readonly report: Report<K>; }): QualityRejected<K>
```

```ts
message: string
_tag: "QualityRejected"
report: Report<K>
```

- [`QualityRejected._tag`](/foldy/docs/reference/quality/QualityRejected/#member-_tag) — Catch `QualityRejected` in the Effect error channel.
- [`QualityRejected.message`](/foldy/docs/reference/quality/QualityRejected/#member-message) — A short summary with the number of failed checks.
- [`QualityRejected.report`](/foldy/docs/reference/quality/QualityRejected/#member-report) — The original report with every check and violation.

## Troubleshooting

- [`QualityRejected`](/foldy/docs/troubleshooting/#QualityRejected) — Inspect `report.violations` for each measured value and limit. [Review the rules](/foldy/docs/quality.md) and the input before writing. Only `Quality.enforce` turns a failed report into this error.

## See also

- [Data quality before loading a batch](/foldy/docs/quality.md)

[`Quality.enforce`](/foldy/docs/reference/quality/Quality.enforce.md) · [`Quality.Report`](/foldy/docs/reference/quality/Quality.Report.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/enforce.ts#L4)
