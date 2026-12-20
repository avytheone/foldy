# StoredTable

`@foldy/frame/adapter` · type

The rows owned by a snapshot, their available column metadata and the narrower set of columns declared before reading. Inferred and declared names may differ.

```ts
import type { StoredTable } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface StoredTable {
    readonly rows: ReadonlyArray<object>;
    readonly columns: ColumnNames;
    readonly declaredColumns: ColumnNames;
}
```

- [`StoredTable.rows`](/foldy/docs/reference/frame/adapter/StoredTable/#member-rows) — Rows retained by materialization. Consume them while the owner’s scope is open.
- [`StoredTable.columns`](/foldy/docs/reference/frame/adapter/StoredTable/#member-columns) — Names known after execution. They may be inferred from stored rows.
- [`StoredTable.declaredColumns`](/foldy/docs/reference/frame/adapter/StoredTable/#member-declaredColumns) — Names available before reading. `undefined` means the executor had no complete list when preparing the plan.

### Supporting types

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import type {
  Plan, MaterializedPlan, StoredTable, Operation,
} from "@foldy/frame/adapter"

const input: Plan<never, never> = {
  _tag: "Rows", scope: Symbol(), read: Effect.succeed([{ n: 1 }]),
}
const operation: Operation = { _tag: "Limit", rows: 1 }
const read = Effect.gen(function* () {
  const engine = yield* Frame.Executor
  const snapshot: MaterializedPlan = yield* engine.materialize({
    _tag: "Step", input, scope: Symbol(), operation,
  })
  const table: StoredTable = yield* snapshot.open
  return table.rows
})
const run = read.pipe(Effect.scoped, Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(run)))
```

Expected output

```json
[{"n":1}]
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`MaterializedPlan`](/foldy/docs/reference/frame/adapter/MaterializedPlan.md) · [`Frame.Materialized`](/foldy/docs/reference/frame/Frame.Materialized.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L56)
