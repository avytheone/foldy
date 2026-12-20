# expr.isIn

`@foldy/frame` · member

Test membership in a fixed list of scalar values. The plan copies the list when you build the expression.

```ts
import { Frame } from "@foldy/frame"
```

`expr: Frame.Expr<A, P>` · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

```text
$.x.isIn([0, 1])
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const data = Frame.fromRows([{ x: 0 }, { x: 4 }, { x: null }])
const plan = data.pipe(Frame.select($ => ({
  result: $.x.isIn([0, 1]),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"result":true},{"result":false},{"result":null}]
```

## Behavior

Duplicates have no effect. For an empty list every known input gives false. A missing input still gives null. Null, sparse entries, undefined and nonfinite numbers in the candidate list fail validation with `Frame.InvalidPlan` even on empty input.

## TypeScript

```ts
<L extends Cell>(this: Expr<L, P>, values: readonly CompatibleScalar<NoInfer<L>>[]): Expr<boolean | NullIf<L>, P>
```

### Supporting types

```ts
type Cell = Literal | undefined;
```

```ts
type CompatibleScalar<A> = [
    A
] extends [
    Missing
] ? Exclude<Literal, null> : ScalarFamily<A>;
```

```ts
type Missing = null | undefined;
```

```ts
type ScalarFamily<A> = A extends number ? number : A extends bigint ? bigint : A extends string ? string : A extends boolean ? boolean : never;
```

```ts
type NullIf<A> = null extends A ? null : undefined extends A ? null : never;
```

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Clean up the catalog](/foldy/docs/examples/frame/catalog.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L44)
