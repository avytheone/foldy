# Frame.window

`@foldy/frame` · function

Add a value from the preceding row or the maximum in a partition. The original rows stay in place.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.window(plan, options)
plan.pipe(Frame.window(options))
```

Result `Frame<Omit<A, keyof Added> & Added, E, R>`

## Runnable example

[Set up the workspace](/foldy/docs/start.md). Save as `main.ts` at the root and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { day: 2, x: 5 }, { day: 1, x: 7 },
])
const lagged = readings.pipe(Frame.window({
  partitionBy: () => [],
  orderBy: $ => [$.day.asc()],
  derive: ($, w) => ({ prior: w.lag($.x) }),
}))
const plan = lagged.pipe(Frame.window({
  partitionBy: () => [],
  frame: "whole-partition",
  derive: ($, w) => ({ peak: w.max($.x) }),
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { day: 2, x: 5 }, { day: 1, x: 7 },
])
const lagged = Frame.window(readings, {
  partitionBy: () => [],
  orderBy: $ => [$.day.asc()],
  derive: ($, w) => ({ prior: w.lag($.x) }),
})
const plan = Frame.window(lagged, {
  partitionBy: () => [],
  frame: "whole-partition",
  derive: ($, w) => ({ peak: w.max($.x) }),
})

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"day":2,"x":5,"prior":7,"peak":7},{"day":1,"x":7,"prior":null,"peak":7}]
```

## Which row comes before this one?

`partitionBy` returns an array of expressions. Use `() => []` for one partition. Supply a nonempty `orderBy` with a tie-breaker to define neighbors. In `derive` use `w.lag(value)` for the immediately preceding row within that order. The first row gets `null`. A missing reading occupies its place. Filter it out first only when you want the previous known reading.

Window ordering does not sort the result. In the example the row for day 2 remains first, yet its previous value comes from day 1. Apply `Frame.orderBy` separately to present the rows.

## One maximum for every row

Alternatively, pass `frame: "whole-partition"`, omit `orderBy` and use `w.max(value)`. Every row receives the maximum known value in its partition, including rows where the value is null. An all-null partition gets null. Both variants infer nullable columns from `derive`. A name collision replaces the old field.

## Limits and failures

The local executor buffers the rows. Empty input yields no rows. The plan retains the source’s errors and services. A window expression belongs to this call only. To lag a maximum, chain two windows. Polars rejects window operations.

## TypeScript

Overload 1

```ts
<A extends object, const P extends Projection>(options: OrderedLag<A, P>): Transform<A, Merge<A, Values<P>>>
```

Overload 2

```ts
<A extends object, const P extends Projection>(options: WholePartition<A, P>): Transform<A, Merge<A, Values<P>>>
```

Overload 3

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: OrderedLag<A, P>): Frame<Merge<A, Values<P>>, E, R>
```

Overload 4

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: WholePartition<A, P>): Frame<Merge<A, Values<P>>, E, R>
```

### Supporting types

```ts
type Projection<P extends ExprPhase = "row"> = {
    readonly [column: string]: Expr<unknown, P>;
    readonly [column: symbol]: never;
};
```

```ts
type OrderedLag<A extends object, P> = Partition<A> & {
    readonly frame?: never;
    readonly orderBy: (fields: Fields<A>) => NonEmpty<SortKey>;
    readonly derive: (fields: Fields<A>, window: LagWindow) => P;
};
```

```ts
type Partition<A extends object> = {
    readonly partitionBy: (fields: Fields<A>) => ReadonlyArray<Expr<Literal>>;
};
```

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type Merge<A, B> = Simplify<Omit<A, keyof B> & B>;
```

```ts
type Simplify<A> = {
    [K in keyof A]: A[K];
};
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

```ts
type WholePartition<A extends object, P> = Partition<A> & {
    readonly frame: "whole-partition";
    readonly orderBy?: never;
    readonly derive: (fields: Fields<A>, window: WholePartitionWindow) => P;
};
```

### Other import paths

- `import type { window } from "@foldy/frame/adapter"` · `typeof window`

## See also

- [Window functions](/foldy/docs/window.md)

- [Did stock fall overnight?](/foldy/docs/examples/frame/window.md)

[`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`LagWindow`](/foldy/docs/reference/frame/adapter/LagWindow.md) · [`WholePartitionWindow`](/foldy/docs/reference/frame/adapter/WholePartitionWindow.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`Frame.SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md) · [`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`ExprValue`](/foldy/docs/reference/frame/adapter/ExprValue.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L314)
