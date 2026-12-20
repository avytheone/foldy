# RowExpressionScope

`@foldy/frame/adapter` · type

A unique symbol paired with the `Frame.Fields` used to build isolated expressions. Keep the two together when storing columns.

```ts
import type { RowExpressionScope } from "@foldy/frame/adapter"
```

## TypeScript

```ts
interface RowExpressionScope<A extends object> {
    readonly scope: symbol;
    readonly fields: Fields<A>;
}
```

- [`RowExpressionScope.scope`](/foldy/docs/reference/frame/adapter/RowExpressionScope-type/#member-scope) — Identity used to bind expressions to this input. A field with the same name in a different scope is a different reference.
- [`RowExpressionScope.fields`](/foldy/docs/reference/frame/adapter/RowExpressionScope-type/#member-fields) — Column expressions bound to this token. Build all expressions of the same projection from these fields.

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

[`rowExpressionScope`](/foldy/docs/reference/frame/adapter/rowExpressionScope.md) · [`ScopedColumns`](/foldy/docs/reference/frame/adapter/ScopedColumns.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L39)
