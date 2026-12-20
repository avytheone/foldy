# rowExpressionScope

`@foldy/frame/adapter` · function

Create a fresh expression context without a source or executor. Each call creates a distinct identity even for identical row types.

```ts
import { rowExpressionScope } from "@foldy/frame/adapter"
```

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

## Behavior

Construct every expression from the returned `fields` and carry `scope` into the projection. Mixing two contexts can fail with `Frame.InvalidPlan`. No records are read during construction.

## TypeScript

```ts
<A extends object>(): RowExpressionScope<A>
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`RowExpressionScope`](/foldy/docs/reference/frame/adapter/RowExpressionScope-type.md) · [`selectFloat64`](/foldy/docs/reference/frame/adapter/selectFloat64.md) · [`expressionNode`](/foldy/docs/reference/frame/adapter/expressionNode.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L45)
