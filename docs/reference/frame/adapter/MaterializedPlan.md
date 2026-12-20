# MaterializedPlan

`@foldy/frame/adapter` · type

The scoped snapshot node returned by an executor. `open` yields a stored table while the scope is alive and fails with `Frame.ExpiredMaterialization` afterward.

```ts
import type { MaterializedPlan } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type MaterializedPlan = Extract<Plan<never, never>, {
    _tag: "Materialized";
}>;
```

```ts
scope: symbol
exact?: boolean | undefined
columns: ColumnNames
open: Effect.Effect<StoredTable, ExpiredMaterialization, never>
```

- [`MaterializedPlan._tag`](/foldy/docs/reference/frame/adapter/MaterializedPlan/#member-_tag) — Identifies a snapshot owned by an execution scope.
- [`MaterializedPlan.exact`](/foldy/docs/reference/frame/adapter/MaterializedPlan/#member-exact) — Whether exact rational arithmetic is in effect here. A compatible executor must honor the requested arithmetic.
- [`MaterializedPlan.scope`](/foldy/docs/reference/frame/adapter/MaterializedPlan/#member-scope) — Identity used to bind expressions to this input. A field with the same name in a different scope is a different reference.
- [`MaterializedPlan.open`](/foldy/docs/reference/frame/adapter/MaterializedPlan/#member-open) — An Effect yielding a `StoredTable` while the scope is live. A later open fails with `Frame.ExpiredMaterialization`.
- [`MaterializedPlan.columns`](/foldy/docs/reference/frame/adapter/MaterializedPlan/#member-columns) — Column names known after storing the result. A missing set means unknown names.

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

[`StoredTable`](/foldy/docs/reference/frame/adapter/StoredTable.md) · [`Frame.materialize`](/foldy/docs/reference/frame/Frame.materialize.md) · [`Frame.ExecutorService`](/foldy/docs/reference/frame/Frame.ExecutorService.md) · [`Plan`](/foldy/docs/reference/frame/adapter/Plan.md) · [`Frame.ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L112)
