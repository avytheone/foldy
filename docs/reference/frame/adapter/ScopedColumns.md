# ScopedColumns

`@foldy/frame/adapter` · type

A scope and an ordered array of pairs, each naming an output and giving its expression. `V` constrains cell values and `N` constrains output names.

```ts
import type { ScopedColumns } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface ScopedColumns<V = unknown, N extends string = string> {
    readonly scope: symbol;
    readonly entries: ReadonlyArray<readonly [
        name: N,
        expression: Expr<V>
    ]>;
}
```

- [`ScopedColumns.scope`](/foldy/docs/reference/frame/adapter/ScopedColumns/#member-scope) — Identity used to bind expressions to this input. A field with the same name in a different scope is a different reference.
- [`ScopedColumns.entries`](/foldy/docs/reference/frame/adapter/ScopedColumns/#member-entries) — Ordered pairs of output name and expression. Evaluate each against the original input of the projection.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"
import {
  rowExpressionScope, selectFloat64, type RowExpressionScope, type ScopedColumns,
} from "@foldy/frame/adapter"

const input: RowExpressionScope<{ x: number }> = rowExpressionScope()
const columns: ScopedColumns = {
  scope: input.scope, entries: [["y", input.fields.x.mul(2)]],
}
const plan = selectFloat64(Frame.fromRows([{ x: 2 }]), columns)
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"y":4}]
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`rowExpressionScope`](/foldy/docs/reference/frame/adapter/rowExpressionScope.md) · [`selectFloat64`](/foldy/docs/reference/frame/adapter/selectFloat64.md) · [`extendFloat64`](/foldy/docs/reference/frame/adapter/extendFloat64.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/plan.ts#L8)
