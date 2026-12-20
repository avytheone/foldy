# Operation

`@foldy/frame/adapter` · type

A transformation stored inside a `Step` node. Use `_tag` to distinguish a filter, projection, summary, limit or window. Multi-input plans are separate nodes.

```ts
import type { Operation } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type Operation = {
    readonly _tag: "Filter";
    readonly predicate: Expr<boolean | null>;
    readonly name?: string | undefined;
} | {
    readonly _tag: "RequireValues";
    readonly fields: ReadonlyArray<string>;
} | {
    readonly _tag: "Select" | "Derive";
    readonly columns: Columns;
} | {
    readonly _tag: "OrderBy";
    readonly keys: ReadonlyArray<SortKey>;
} | {
    readonly _tag: "Summarize";
    readonly keys: Columns | null;
    readonly columns: Columns<"group">;
} | WindowOperation | {
    readonly _tag: "Limit";
    readonly rows: number;
};
```

- [`Operation._tag`](/foldy/docs/reference/frame/adapter/Operation/#member-_tag) — Select the transformation’s payload. For example, `Filter` carries a predicate and `Summarize` carries keys and aggregates.

### Supporting types

```ts
type Columns<P extends ExprPhase = "row"> = ReadonlyArray<readonly [
    name: string,
    expression: Expr<unknown, P>
]>;
```

```ts
interface WindowOperation {
    readonly _tag: "Window";
    readonly owner: symbol;
    readonly partitionBy: ReadonlyArray<Expr<Literal>>;
    readonly orderBy: ReadonlyArray<SortKey> | null;
    readonly columns: Columns;
}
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

[`Plan`](/foldy/docs/reference/frame/adapter/Plan.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L71)
