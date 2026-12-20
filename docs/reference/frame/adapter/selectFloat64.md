# selectFloat64

`@foldy/frame/adapter` · function

Project scoped expressions onto exposed binary64 input cells. The output is a lazy frame with dynamic column names.

```ts
import { selectFloat64 } from "@foldy/frame/adapter"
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

This adapter boundary retains source errors and services. Values can be missing. There is no finite-result check on this projection. In an exact local plan inputs are exposed before evaluation. For ordinary typed projections use `Frame.select`.

## TypeScript

```ts
<E, R>(input: Frame<object, E, R>, columns: ScopedColumns): Frame<Readonly<Record<string, unknown>>, E, R>
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`ScopedColumns`](/foldy/docs/reference/frame/adapter/ScopedColumns.md) · [`extendFloat64`](/foldy/docs/reference/frame/adapter/extendFloat64.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L56)
