# Frame.SortKey

`@foldy/frame` · type

A scalar expression and a direction. The phase defaults to row. Return keys in priority order, preferably with a unique tie-breaker. `Frame.orderBy` requires at least one key. When extracting the callback, use `satisfies [Frame.SortKey, ...Frame.SortKey[]]` to retain that guarantee.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.SortKey`

## TypeScript

```ts
interface SortKey<out P extends ExprPhase = "row"> {
    readonly expression: Expr<Literal, P>;
    readonly direction: "asc" | "desc";
}
```

- [`Frame.SortKey.expression`](/foldy/docs/reference/frame/Frame.SortKey/#member-expression) — Expression to evaluate before comparing rows. Normalize an optional number with `expr.fillNull` before sorting.
- [`Frame.SortKey.direction`](/foldy/docs/reference/frame/Frame.SortKey/#member-direction) — Ascending or descending. The local executor places missing keys last in both directions.

### Other import paths

- `import type { SortKey } from "@foldy/frame/adapter"` · `SortKey`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { id: number, score?: number }
const data = Frame.fromRows<Row>([
  { id: 2, score: 8 }, { id: 3 }, { id: 1, score: 8 },
])
const order = ($: Frame.Fields<Row>) => [
  $.score.fillNull(null).desc(), $.id.asc(),
] satisfies [Frame.SortKey, ...Frame.SortKey[]]
const plan = data.pipe(Frame.orderBy(order))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"id":1,"score":8},{"id":2,"score":8},{"id":3}]
```

## See also

- [Filter rows and compute a column](/foldy/docs/transform-rows.md)

[`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md) · [`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame.window`](/foldy/docs/reference/frame/Frame.window.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L24)
