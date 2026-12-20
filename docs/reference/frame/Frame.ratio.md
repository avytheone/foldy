# Frame.ratio

`@foldy/frame` · function

Compute a ratio with an explicit null result when the denominator is zero or either value is missing.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.ratio(Frame.literal(8), $.x)
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: Frame.ratio(Frame.literal(8), $.x),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":null},{"result":2},{"result":null}]
```

## Behavior

The numerator must be an expression. The denominator accepts a number or an expression in the same phase. The type always includes null. In a summary, divide totals for a ratio of sums. Taking the mean of per-row ratios gives equal weight to each known ratio instead.

## TypeScript

```ts
<P extends ExprPhase>(numerator: Expr<Numeric, P>, denominator: Operand<Numeric, NoInfer<P>>): Expr<number | null, P>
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

### Other import paths

- `import type { ratio } from "@foldy/frame/adapter"` · `typeof ratio`

## See also

- [Expressions](/foldy/docs/expressions.md)

- [What share of sales came from members?](/foldy/docs/examples/frame/groups.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md) · [`Frame.sum`](/foldy/docs/reference/frame/Frame.sum.md) · [`Frame.share`](/foldy/docs/reference/frame/Frame.share.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L193)
