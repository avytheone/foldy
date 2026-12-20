# expr.sqrt

`@foldy/frame` · member

Compute the nonnegative square root. Zero is allowed.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.sqrt()
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.sqrt(),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":0},{"result":2},{"result":null}]
```

## Behavior

Missing values yield null. A nonfinite or out-of-domain input causes `Frame.DataViolation` with `numeric-domain`. A nonfinite result gives `numeric-range`. Locally the result crosses a Float64 boundary even in exact mode. In Polars apply the function to rows, with a separate projection after a summary.

## TypeScript

```ts
<L extends Numeric>(this: Expr<L, P>): Expr<number | NullIf<L>, P>
```

### Supporting types

```ts
type Numeric = number | Missing;
```

```ts
type Missing = null | undefined;
```

```ts
type NullIf<A> = null extends A ? null : undefined extends A ? null : never;
```

## Troubleshooting

- [`numeric-domain`](/foldy/docs/troubleshooting/#numeric-domain) — Check finite operands. `expr.log` needs a positive argument and `expr.sqrt` a nonnegative one. Guard the expression with `Frame.ifElse`.
- [`numeric-range`](/foldy/docs/troubleshooting/#numeric-range) — A numerical function produced a nonfinite value. Inspect magnitudes, units and especially the input to `expr.exp`.

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Check the forecast on later shifts](/foldy/docs/examples/stats/holdout.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.exp`](/foldy/docs/reference/frame/expr.exp.md) · [`expr.log`](/foldy/docs/reference/frame/expr.log.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L135)
