# Frame.literal

`@foldy/frame` · function

Use a scalar constant where a projection expects an expression. Its literal type is preserved.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.literal("ok")
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: Frame.literal("ok"),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":"ok"},{"result":"ok"},{"result":"ok"}]
```

## Behavior

Valid literals are numbers, strings, booleans, bigints and null. The default phase is row. A group context can infer a group literal. A constant does not create rows on empty input.

## TypeScript

```ts
<const A extends Literal, P extends ExprPhase = "row">(value: A): Expr<A, P>
```

### Other import paths

- `import type { literal } from "@foldy/frame/adapter"` · `typeof literal`

## See also

- [Expressions](/foldy/docs/expressions.md)

- [What did the count miss?](/foldy/docs/examples/frame/outer-reconciliation.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [How much will the order cost?](/foldy/docs/examples/frame/restock.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L174)
