# Quality.enforce

`@foldy/quality` · function

Return an Effect that succeeds with `void` for a passing report or fails with `QualityRejected`. No services or reads are needed.

```ts
import { Quality } from "@foldy/quality"
```

```text
yield* Quality.enforce(report)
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

## Behavior

Run it before opening a destination. To write the checked rows from a changing input, perform both steps inside the same materialized scope.

## TypeScript

```ts
<K extends string>(report: Report<K>): Effect.Effect<void, QualityRejected<K>>
```

## See also

- [Data quality before loading a batch](/foldy/docs/quality.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)

[`Quality.Report`](/foldy/docs/reference/quality/Quality.Report.md) · [`QualityRejected`](/foldy/docs/reference/quality/QualityRejected.md) · [`Frame.run`](/foldy/docs/reference/frame/Frame.run.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/quality/src/enforce.ts#L11)
