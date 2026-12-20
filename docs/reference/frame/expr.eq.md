# expr.eq

`@foldy/frame` · member

Test equality without converting between strings, numbers, booleans and bigints.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.eq(4)
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.eq(4),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":false},{"result":true},{"result":null}]
```

## Behavior

Compare like scalar types. If either operand is null or undefined, the result is null. A filter keeps only true. The comparison inherits the expression’s phase, so it can also compare aggregate results in a summary.

Use `expr.isNull` to find missing values. A comparison with null is itself unknown.

## TypeScript

```ts
<L extends Cell, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>): Expr<boolean | NullIf<L | R>, P>
```

### Supporting types

```ts
type Cell = Literal | undefined;
```

```ts
type Missing = null | undefined;
```

```ts
type ScalarFamily<A> = A extends number ? number : A extends bigint ? bigint : A extends string ? string : A extends boolean ? boolean : never;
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
- [Clean up the catalog](/foldy/docs/examples/frame/catalog.md)
- [Did stock fall overnight?](/foldy/docs/examples/frame/window.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`expr.isIn`](/foldy/docs/reference/frame/expr.isIn.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L38)
