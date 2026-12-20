# Plan

`@foldy/frame/adapter` · type

The internal plan protocol consumed by an executor. Each node has a scope and a tag. Follow its inputs and retain the source error and service types.

```ts
import type { Plan } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type Plan<E, R> = {
    readonly scope: symbol;
    readonly exact?: boolean | undefined;
} & ({
    readonly _tag: "Rows";
    readonly origin?: "fromRows" | "fromEffect";
    readonly read: Effect.Effect<ReadonlyArray<object>, E, R>;
    readonly schema?: SchemaAST.AST | undefined;
} | {
    readonly _tag: "Stream";
    readonly rows: Stream.Stream<object, E, R>;
    readonly schema?: SchemaAST.AST | undefined;
} | {
    readonly _tag: "External";
    readonly source: ExternalSource;
} | {
    readonly _tag: "Join";
    readonly left: Plan<E, R>;
    readonly right: Plan<E, R>;
    readonly options: JoinOptions;
} | (Address & {
    readonly input: Plan<E, R>;
}) | {
    readonly _tag: "Concat";
    readonly inputs: ReadonlyArray<Plan<E, R>>;
} | {
    readonly _tag: "Pivot";
    readonly input: Plan<E, R>;
    readonly options: PivotOptions;
} | {
    readonly _tag: "Unpivot";
    readonly input: Plan<E, R>;
    readonly options: UnpivotOptions;
} | {
    readonly _tag: "Distinct";
    readonly input: Plan<E, R>;
    readonly fields: ReadonlyArray<string>;
} | {
    readonly _tag: "DropDuplicates";
    readonly input: Plan<E, R>;
    readonly options: DropDuplicatesOptions;
} | {
    readonly _tag: "Diff";
    readonly before: Plan<E, R>;
    readonly after: Plan<E, R>;
    readonly options: DiffOptions;
} | {
    readonly _tag: "Arithmetic";
    readonly input: Plan<E, R>;
    readonly options: ArithmeticOptions;
} | {
    readonly _tag: "Float64Projection";
    readonly input: Plan<E, R>;
    readonly projection: Float64Projection;
} | {
    readonly _tag: "Materialized";
    readonly columns: ColumnNames;
    readonly open: Effect.Effect<StoredTable, ExpiredMaterialization>;
} | {
    readonly _tag: "GroupBy";
    readonly input: Plan<E, R>;
    readonly keys: Columns;
} | {
    readonly _tag: "Step";
    readonly input: Plan<E, R>;
    readonly operation: Operation;
});
```

- [`Plan._tag`](/foldy/docs/reference/frame/adapter/Plan/#member-_tag) — Distinguish source, single-input step and multi-input plan variants before visiting their inputs.
- [`Plan.exact`](/foldy/docs/reference/frame/adapter/Plan/#member-exact) — Whether exact rational arithmetic is in effect here. A compatible executor must honor the requested arithmetic.
- [`Plan.scope`](/foldy/docs/reference/frame/adapter/Plan/#member-scope) — Identity used to bind expressions to this input. A field with the same name in a different scope is a different reference.

### Supporting types

```ts
interface JoinOptions {
    readonly on: ReadonlyArray<string>;
    readonly how: "left" | "inner" | "semi" | "anti";
    readonly cardinality: JoinCardinality;
}
```

```ts
interface PivotOptions {
    readonly index: ReadonlyArray<string>;
    readonly columns: string;
    readonly values: string;
    readonly levels: ReadonlyArray<string>;
    readonly fill: Literal;
}
```

```ts
interface UnpivotOptions {
    readonly columns: ReadonlyArray<string>;
    readonly namesTo: string;
    readonly valuesTo: string;
}
```

```ts
interface DropDuplicatesOptions {
    readonly by: ReadonlyArray<string>;
    readonly keep: "first" | "last" | "none";
}
```

```ts
interface DiffOptions {
    readonly key: ReadonlyArray<string>;
    readonly compare: ReadonlyArray<string>;
}
```

```ts
interface ArithmeticOptions {
    readonly mode: "exact-rational";
    readonly inputs: "binary64-exact";
}
```

```ts
type Float64Projection = Float64Extension | {
    readonly _tag: "Select";
    readonly columns: ScopedColumns;
};
```

```ts
type Float64Extension<N extends string = string> = {
    readonly _tag: "Extend";
    readonly bindings: ScopedColumns<number | null | undefined>;
    readonly columns: ScopedColumns<number, N>;
} | {
    readonly _tag: "Invalid";
    readonly message: string;
};
```

```ts
type ColumnNames = ReadonlySet<string> | undefined;
```

```ts
type Columns<P extends ExprPhase = "row"> = ReadonlyArray<readonly [
    name: string,
    expression: Expr<unknown, P>
]>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Layer } from "effect"
import { Frame } from "@foldy/frame"
import type { Plan, Output } from "@foldy/frame/adapter"

const calls: string[] = []
const log = <E, R>(plan: Plan<E, R>, output: Output) =>
  calls.push(plan._tag + "/" + output._tag)

const traced = Layer.effect(Frame.Executor,
  Frame.Executor.useSync(base => Frame.Executor.of({
    ...base,
    execute: (plan, out) => {
      log(plan, out)
      return base.execute(plan, out)
    },
  })),
).pipe(Layer.provide(Frame.local))

const rows = Frame.fromRows([{ id: 1 }])
const task = Effect.all([Frame.preview(rows, { rows: 1 }), Frame.collect(rows)])
await Effect.runPromise(task.pipe(Effect.provide(traced)))
console.log(JSON.stringify(calls))
```

Expected output

```json
["Rows/Preview","Rows/Collect"]
```

## Behavior

Programs that only need to inspect a plan should use `Frame.explain`. A plan may carry live effects and streams, so serializing it will not produce a portable query.

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`Operation`](/foldy/docs/reference/frame/adapter/Operation.md) · [`Output`](/foldy/docs/reference/frame/adapter/Output.md) · [`Frame.ExecutorService`](/foldy/docs/reference/frame/Frame.ExecutorService.md) · [`Frame.explain`](/foldy/docs/reference/frame/Frame.explain.md) · [`ExternalSource`](/foldy/docs/reference/frame/adapter/ExternalSource.md) · [`Frame.JoinCardinality`](/foldy/docs/reference/frame/Frame.JoinCardinality.md) · [`Address`](/foldy/docs/reference/frame/adapter/Address.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`ScopedColumns`](/foldy/docs/reference/frame/adapter/ScopedColumns.md) · [`StoredTable`](/foldy/docs/reference/frame/adapter/StoredTable.md) · [`Frame.ExpiredMaterialization`](/foldy/docs/reference/frame/Frame.ExpiredMaterialization.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L93)
