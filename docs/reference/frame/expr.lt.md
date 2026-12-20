# expr.lt

`@foldy/frame` · member

Test an upper bound excluding its endpoint.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.lt(4)
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.lt(4),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":true},{"result":false},{"result":null}]
```

## Behavior

Compare like scalar types. If either operand is null or undefined, the result is null. A filter keeps only true. The comparison inherits the expression’s phase, so it can also compare aggregate results in a summary.

## TypeScript

```ts
<L extends Ordered | Missing, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>): Expr<boolean | NullIf<L | R>, P>
```

### Supporting types

```ts
type Ordered = number | bigint | string;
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

- [Which records are running low?](/foldy/docs/examples/frame/shelf.md)
- [Read the distributor’s CSV](/foldy/docs/examples/io/csv-report.md)
- [Send the order as CSV](/foldy/docs/examples/io/convert.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.lte`](/foldy/docs/reference/frame/expr.lte.md) · [`expr.gte`](/foldy/docs/reference/frame/expr.gte.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L70)
