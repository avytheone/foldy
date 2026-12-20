# expr.sub

`@foldy/frame` · member

Subtract the argument from the current expression. For the reverse order use `Frame.literal(3).sub($.x)`.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.sub(3)
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.sub(3),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":-3},{"result":1},{"result":null}]
```

## Behavior

The right operand can be a number or a numeric expression in the same phase. Missing on either side yields null, including an absent optional field. Standard local arithmetic uses binary64. For exact local intermediates see `Frame.withArithmetic`.

## TypeScript

```ts
<L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>): Expr<number | NullIf<L | R>, P>
```

### Supporting types

```ts
type Numeric = number | Missing;
```

```ts
type Missing = null | undefined;
```

```ts
type Operand<A, P extends ExprPhase> = (A & Literal) | Expr<A, P>;
```

```ts
type NullIf<A> = null extends A ? null : undefined extends A ? null : never;
```

## See also

- [Expressions](/foldy/docs/expressions.md)

- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [How much will the order cost?](/foldy/docs/examples/frame/restock.md)
- [Which price tags need changing?](/foldy/docs/examples/frame/optics.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.add`](/foldy/docs/reference/frame/expr.add.md) · [`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L103)
