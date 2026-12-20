# expr.and

`@foldy/frame` · member

Combine predicates. False on either side decides the result. Two true answers give true. Every remaining case is null.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.gt(0).and($.x.lt(5))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.gt(0).and($.x.lt(5)),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":false},{"result":true},{"result":null}]
```

## Behavior

Both operands are evaluated locally. A hidden division by zero can still fail. Guard such an expression with `Frame.ifElse`. To combine several conditions, chain methods on a predicate in the same row or group phase.

## TypeScript

```ts
<L extends Predicate, R extends Predicate>(this: Expr<L, P>, right: Operand<R, P>): Expr<boolean | NullIf<L | R>, P>
```

### Supporting types

```ts
type Predicate = boolean | Missing;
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

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [Which day received the adjustment?](/foldy/docs/examples/frame/preparation.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.or`](/foldy/docs/reference/frame/expr.or.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L80)
