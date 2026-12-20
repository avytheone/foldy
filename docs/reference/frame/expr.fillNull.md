# expr.fillNull

`@foldy/frame` · member

Substitute a compatible literal or expression for a missing value. Zero, false and empty strings survive.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.fillNull(-1)
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.fillNull(-1),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":0},{"result":4},{"result":-1}]
```

## Behavior

The local evaluator computes the fallback only for null or undefined inputs. The output type keeps known input values and includes the fallback type only when the input permits a missing value. A nullable fallback can still return null.

## TypeScript

```ts
<L extends Cell, const R extends Missing | CompatibleScalar<NoInfer<L>>>(this: Expr<L, P>, fallback: Operand<R, P>): Expr<Exclude<L, Missing> | ([Extract<L, Missing>] extends [never] ? never : R), P>
```

### Supporting types

```ts
type Cell = Literal | undefined;
```

```ts
type Missing = null | undefined;
```

```ts
type CompatibleScalar<A> = [
    A
] extends [
    Missing
] ? Exclude<Literal, null> : ScalarFamily<A>;
```

```ts
type ScalarFamily<A> = A extends number ? number : A extends bigint ? bigint : A extends string ? string : A extends boolean ? boolean : never;
```

```ts
type Operand<A, P extends ExprPhase> = (A & Literal) | Expr<A, P>;
```

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [Clean up the catalog](/foldy/docs/examples/frame/catalog.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L54)
