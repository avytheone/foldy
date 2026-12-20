# Frame.ifElse

`@foldy/frame` · function

Choose the first branch when the predicate is true. Both false and missing conditions take the fallback.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.ifElse($.x.gt(0), "up", "other")
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: Frame.ifElse($.x.gt(0), "up", "other"),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":"other"},{"result":"up"},{"result":"other"}]
```

## Behavior

Pass literals or expressions in the predicate’s phase. TypeScript infers the union of branch values. Locally only the selected branch is evaluated for the row, so you can guard a logarithm. Both branches must still form a valid plan. Polars also requires compatible physical types.

## TypeScript

```ts
<P extends ExprPhase, const T, const F>(when: Expr<Predicate, P>, then: T & Operand<Cell, NoInfer<P>>, otherwise: F & Operand<Cell, NoInfer<P>>): Expr<ExprValue<T> | ExprValue<F>, P>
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
type Cell = Literal | undefined;
```

### Other import paths

- `import type { ifElse } from "@foldy/frame/adapter"` · `typeof ifElse`

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [Invite a visitor to listen](/foldy/docs/examples/stats/invitations.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`expr.and`](/foldy/docs/reference/frame/expr.and.md) · [`expr.log`](/foldy/docs/reference/frame/expr.log.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`ExprValue`](/foldy/docs/reference/frame/adapter/ExprValue.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L179)
