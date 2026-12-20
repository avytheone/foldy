# expr.isNotNull

`@foldy/frame` · member

Return a definite boolean, false for null, undefined or an absent property.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.isNotNull()
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.isNotNull(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":true},{"result":true},{"result":false}]
```

## Behavior

A `Frame.where` predicate does not change the row type. For a required and non-nullable field downstream use `Frame.requireValues`.

## TypeScript

```ts
(): Expr<boolean, P>
```

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [Which day received the adjustment?](/foldy/docs/examples/frame/preparation.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L94)
