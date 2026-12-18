# Filter rows and compute a column

Export the requests that exceeded a 100 ms budget. Show the largest overruns first and omit the internal region code. Save as `slow.ts` after [setup](/foldy/docs/start.md), then run `bun slow.ts`.

## Build the export in stages

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const requests = Frame.fromRows([
  { id: 11, ms: 175, region: "east" },
  { id: 12, ms: 100, region: "west" },
  { id: 13, ms: 120, region: "east" },
])
const budget = 100
const measured = requests.pipe(Frame.derive($ => ({
  over: $.ms.sub(budget),
})))
const slow = measured.pipe(Frame.where($ => $.over.gt(0)))
const exportRows = slow.pipe(
  Frame.orderBy($ => [$.over.desc(), $.id.asc()]),
  Frame.select($ => ({ request: $.id, extraMs: $.over })),
)
type ExportRow = Frame.Row<typeof exportRows>
const rows: readonly ExportRow[] = await Effect.runPromise(
  Frame.collect(exportRows).pipe(Effect.provide(Frame.local)),
)
console.log(JSON.stringify(rows))
```

```json
[{"request":11,"extraMs":75},{"request":13,"extraMs":20}]
```

| Step | Fields in the result | Check |
| --- | --- | --- |
| `measured` | `id`, `ms`, `region` and `over: number` | 75, 0, 20 |
| `slow` | Same fields | Request 12 hit the budget exactly. |
| `exportRows` | `request: number`, `extraMs: number` | Two rows with predictable tie order |

`Frame.derive` keeps the input fields. The next step can use `over` as a regular numeric expression. `Frame.where` decides which rows survive. `Frame.select` lists exactly what a caller can see. Moving the projection before the sort removes `id` and `over`. TypeScript will ask you to use the new names.

## Check the policy at the boundary

Change `gt(0)` to `gte(0)` to include requests exactly at the budget. Change the budget to 175 with the original strict comparison and the array is empty. If a duration can be missing, [count missing times](/foldy/docs/missing-values.md) before trusting the list.

To write a file, feed `exportRows` directly to a [CSV destination](/foldy/docs/destinations.md). For a daily alert, [extract the rule](/foldy/docs/reuse-transform.md) so tests and production code share it.

## API in this code

[`Frame.fromRows`](/foldy/docs/reference/frame/Frame.fromRows.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.Row`](/foldy/docs/reference/frame/Frame.Row.md) · [`Frame.collect`](/foldy/docs/reference/frame/Frame.collect.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
