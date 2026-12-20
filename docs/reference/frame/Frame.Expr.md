# Frame.Expr

`@foldy/frame` · type

An expression representing a value `A` in phase `P`. The phase defaults to `"row"`. Aggregates use `"group"`.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Expr`

## TypeScript

```ts
type Expr<A, P extends ExprPhase = "row"> = Expression<A, P>;
```

```ts
eq: <L extends Cell, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
isIn: <L extends Cell>(this: Expr<L, P>, values: readonly CompatibleScalar<NoInfer<L>>[]) => Expr<boolean | NullIf<L>, P>
fillNull: <L extends Cell, const R extends Missing | CompatibleScalar<NoInfer<L>>>(this: Expr<L, P>, fallback: Operand<R, P>) => Expr<Exclude<L, Missing> | ([Extract<L, Missing>] extends [never] ? never : R), P>
gt: <L extends Ordered | Missing, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
gte: <L extends Ordered | Missing, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
lt: <L extends Ordered | Missing, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
lte: <L extends Ordered | Missing, R extends Missing | ScalarFamily<L>>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
and: <L extends Predicate, R extends Predicate>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
or: <L extends Predicate, R extends Predicate>(this: Expr<L, P>, right: Operand<R, P>) => Expr<boolean | NullIf<L | R>, P>
isNull: () => Expr<boolean, P>
isNotNull: () => Expr<boolean, P>
add: <L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>) => Expr<number | NullIf<L | R>, P>
sub: <L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>) => Expr<number | NullIf<L | R>, P>
mul: <L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>) => Expr<number | NullIf<L | R>, P>
div: <L extends Numeric, R extends Numeric>(this: Expr<L, P>, right: Operand<R, P>) => Expr<number | NullIf<L | R>, P>
toFloat64: <L extends Numeric>(this: Expr<L, P>) => Expr<number | Extract<L, Missing>, P>
exp: <L extends Numeric>(this: Expr<L, P>) => Expr<number | NullIf<L>, P>
log: <L extends Numeric>(this: Expr<L, P>) => Expr<number | NullIf<L>, P>
sqrt: <L extends Numeric>(this: Expr<L, P>) => Expr<number | NullIf<L>, P>
asString: <L extends Cell>(this: Expr<L, P>) => Expr<string | NullIf<L>, P>
asc: (this: Expr<Literal, P>) => SortKey<P>
desc: (this: Expr<Literal, P>) => SortKey<P>
```

- [`Frame.Expr.eq`](/foldy/docs/reference/frame/Frame.Expr/#member-eq) — Test equality without converting between strings, numbers, booleans and bigints. [Example](/foldy/docs/reference/frame/expr.eq.md)
- [`Frame.Expr.gt`](/foldy/docs/reference/frame/Frame.Expr/#member-gt) — Select values strictly above a threshold. Equality is false. [Example](/foldy/docs/reference/frame/expr.gt.md)
- [`Frame.Expr.gte`](/foldy/docs/reference/frame/Frame.Expr/#member-gte) — Test a lower bound including its endpoint. [Example](/foldy/docs/reference/frame/expr.gte.md)
- [`Frame.Expr.lt`](/foldy/docs/reference/frame/Frame.Expr/#member-lt) — Test an upper bound excluding its endpoint. [Example](/foldy/docs/reference/frame/expr.lt.md)
- [`Frame.Expr.lte`](/foldy/docs/reference/frame/Frame.Expr/#member-lte) — Test whether a value is less than or equal to the argument. [Example](/foldy/docs/reference/frame/expr.lte.md)
- [`Frame.Expr.isIn`](/foldy/docs/reference/frame/Frame.Expr/#member-isIn) — Test membership in a fixed list of scalar values. The plan copies the list when you build the expression. [Example](/foldy/docs/reference/frame/expr.isIn.md)
- [`Frame.Expr.and`](/foldy/docs/reference/frame/Frame.Expr/#member-and) — Combine predicates. False on either side decides the result. Two true answers give true. Every remaining case is null. [Example](/foldy/docs/reference/frame/expr.and.md)
- [`Frame.Expr.or`](/foldy/docs/reference/frame/Frame.Expr/#member-or) — Accept either predicate. True on either side decides the result. Two false answers give false. Every remaining case is null. [Example](/foldy/docs/reference/frame/expr.or.md)
- [`Frame.Expr.isNull`](/foldy/docs/reference/frame/Frame.Expr/#member-isNull) — Return true for null, undefined or an absent property. Zero, false, an empty string and NaN are present. [Example](/foldy/docs/reference/frame/expr.isNull.md)
- [`Frame.Expr.isNotNull`](/foldy/docs/reference/frame/Frame.Expr/#member-isNotNull) — Return a definite boolean, false for null, undefined or an absent property. [Example](/foldy/docs/reference/frame/expr.isNotNull.md)
- [`Frame.Expr.fillNull`](/foldy/docs/reference/frame/Frame.Expr/#member-fillNull) — Substitute a compatible literal or expression for a missing value. Zero, false and empty strings survive. [Example](/foldy/docs/reference/frame/expr.fillNull.md)
- [`Frame.Expr.add`](/foldy/docs/reference/frame/Frame.Expr/#member-add) — Add a number to the current expression. [Example](/foldy/docs/reference/frame/expr.add.md)
- [`Frame.Expr.sub`](/foldy/docs/reference/frame/Frame.Expr/#member-sub) — Subtract the argument from the current expression. For the reverse order use `Frame.literal(3).sub($.x)`. [Example](/foldy/docs/reference/frame/expr.sub.md)
- [`Frame.Expr.mul`](/foldy/docs/reference/frame/Frame.Expr/#member-mul) — Multiply two numeric values in one row or summary. [Example](/foldy/docs/reference/frame/expr.mul.md)
- [`Frame.Expr.div`](/foldy/docs/reference/frame/Frame.Expr/#member-div) — Divide by the argument. Use this operation when a zero divisor indicates bad data. [Example](/foldy/docs/reference/frame/expr.div.md)
- [`Frame.Expr.sqrt`](/foldy/docs/reference/frame/Frame.Expr/#member-sqrt) — Compute the nonnegative square root. Zero is allowed. [Example](/foldy/docs/reference/frame/expr.sqrt.md)
- [`Frame.Expr.exp`](/foldy/docs/reference/frame/Frame.Expr/#member-exp) — Compute e raised to the given power. A large positive value can overflow. [Example](/foldy/docs/reference/frame/expr.exp.md)
- [`Frame.Expr.log`](/foldy/docs/reference/frame/Frame.Expr/#member-log) — Take the natural logarithm of a positive number. The example explicitly maps nonpositive values to null. [Example](/foldy/docs/reference/frame/expr.log.md)
- [`Frame.Expr.asString`](/foldy/docs/reference/frame/Frame.Expr/#member-asString) — Convert a scalar to text. A missing value stays null. [Example](/foldy/docs/reference/frame/expr.asString.md)
- [`Frame.Expr.toFloat64`](/foldy/docs/reference/frame/Frame.Expr/#member-toFloat64) — Round the current numeric expression to binary64 before further operations. Keeps undefined and null distinct locally. [Example](/foldy/docs/reference/frame/expr.toFloat64.md)
- [`Frame.Expr.asc`](/foldy/docs/reference/frame/Frame.Expr/#member-asc) — Create an ascending sort key. Smaller values come first. [Example](/foldy/docs/reference/frame/expr.asc.md)
- [`Frame.Expr.desc`](/foldy/docs/reference/frame/Frame.Expr/#member-desc) — Create a descending sort key. Larger values come first. [Example](/foldy/docs/reference/frame/expr.desc.md)

[`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`expr.isIn`](/foldy/docs/reference/frame/expr.isIn.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`expr.gt`](/foldy/docs/reference/frame/expr.gt.md) · [`expr.gte`](/foldy/docs/reference/frame/expr.gte.md) · [`expr.lt`](/foldy/docs/reference/frame/expr.lt.md) · [`expr.lte`](/foldy/docs/reference/frame/expr.lte.md) · [`expr.and`](/foldy/docs/reference/frame/expr.and.md) · [`expr.or`](/foldy/docs/reference/frame/expr.or.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`expr.isNotNull`](/foldy/docs/reference/frame/expr.isNotNull.md) · [`expr.add`](/foldy/docs/reference/frame/expr.add.md) · [`expr.sub`](/foldy/docs/reference/frame/expr.sub.md) · [`expr.mul`](/foldy/docs/reference/frame/expr.mul.md) · [`expr.div`](/foldy/docs/reference/frame/expr.div.md) · [`expr.toFloat64`](/foldy/docs/reference/frame/expr.toFloat64.md) · [`expr.exp`](/foldy/docs/reference/frame/expr.exp.md) · [`expr.log`](/foldy/docs/reference/frame/expr.log.md) · [`expr.sqrt`](/foldy/docs/reference/frame/expr.sqrt.md) · [`expr.asString`](/foldy/docs/reference/frame/expr.asString.md) · [`expr.asc`](/foldy/docs/reference/frame/expr.asc.md) · [`expr.desc`](/foldy/docs/reference/frame/expr.desc.md)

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

```ts
type CompatibleScalar<A> = [
    A
] extends [
    Missing
] ? Exclude<Literal, null> : ScalarFamily<A>;
```

```ts
type Ordered = number | bigint | string;
```

```ts
type Predicate = boolean | Missing;
```

```ts
type Numeric = number | Missing;
```

### Other import paths

- `import type { Expr } from "@foldy/frame/adapter"` · `Expr`
- `import type { Expr } from "@foldy/frame/selection"` · `Expr`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

type Row = { x: number }
type Phase = Extract<Frame.ExprPhase, "row">
const above = ($: Frame.Fields<Row>): Frame.Expr<boolean, Phase> =>
  $.x.gt(0)
const plan = Frame.fromRows([{ x: 1 }, { x: 0 }]).pipe(
  Frame.summarize($ => ({ n: Frame.countWhere(above($)) })),
)

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"n":1}]
```

## Behavior

Create expressions from `$`, literals and operations. Methods return more expressions. Ordinary JavaScript operators cannot inspect the future row. Build a new expression for each input scope and run the surrounding frame with an executor.

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`expr.eq`](/foldy/docs/reference/frame/expr.eq.md) · [`expr.fillNull`](/foldy/docs/reference/frame/expr.fillNull.md) · [`expr.add`](/foldy/docs/reference/frame/expr.add.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`Frame.SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L152)
