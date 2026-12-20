# expr.div

`@foldy/frame` · member

Divide by the argument. Use this operation when a zero divisor indicates bad data.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.div(2)
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.div(2),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":0},{"result":2},{"result":null}]
```

## Behavior

The right operand can be a number or a numeric expression in the same phase. Missing on either side yields null, including an absent optional field. Standard local arithmetic uses binary64. For exact local intermediates see `Frame.withArithmetic`.

With a known numerator, division by zero fails locally with `Frame.DataViolation` (rule `division-by-zero`). For ordinary Polars projections supply a nonzero constant divisor. Use `Frame.ratio` for a nullable answer with a variable denominator.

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

## Troubleshooting

- [`division-by-zero`](/foldy/docs/troubleshooting/#division-by-zero) — The divisor is zero. Use `Frame.ratio` if the intended result is missing, or reject the observation.

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Split a royalty seven ways](/foldy/docs/examples/frame/royalties.md)
- [Allow time for the next listener](/foldy/docs/examples/stats/listening-time.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.ratio`](/foldy/docs/reference/frame/Frame.ratio.md) · [`Frame.DataViolation`](/foldy/docs/reference/frame/Frame.DataViolation.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L114)
