# Frame.window

`@foldy/frame` · function

Read neighbors, fill missing values, number rows or repeat a maximum. Keep each row in its input position.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.window(plan, options)
plan.pipe(Frame.window(options))
```

Result `Frame<Omit<A, keyof Added> & Added, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const readings = Frame.fromRows([
  { day: 2, x: null }, { day: 3, x: 0 }, { day: 1, x: 7 },
])
const lagged = readings.pipe(Frame.window({
  partitionBy: () => [],
  orderBy: $ => [$.day.asc()],
  derive: ($, w) => ({
    n: w.rowNumber(), prior: w.lag($.x), next: w.lead($.x, 2),
    past: w.forwardFill($.x), future: w.backwardFill($.x),
  }),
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
  { day: 2, x: null }, { day: 3, x: 0 }, { day: 1, x: 7 },
])
const lagged = Frame.window(readings, {
  partitionBy: () => [],
  orderBy: $ => [$.day.asc()],
  derive: ($, w) => ({
    n: w.rowNumber(), prior: w.lag($.x), next: w.lead($.x, 2),
    past: w.forwardFill($.x), future: w.backwardFill($.x),
  }),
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
[{"day":2,"x":null,"n":2,"prior":7,"next":null,"past":7,"future":0,"peak":7},{"day":3,"x":0,"n":3,"prior":null,"next":null,"past":0,"future":0,"peak":7},{"day":1,"x":7,"n":1,"prior":null,"next":0,"past":7,"future":7,"peak":7}]
```

## Which row comes before this one?

Use `partitionBy: () => []` for one sequence or supply keys for independent partitions. Ordered windows require at least one `orderBy` key. Missing keys sort last. Text follows UTF-16 order. Complete ties retain input order. For reproducible positions include a unique last key. `w.rowNumber()` starts at 1 per partition. A separate `Frame.orderBy` controls presentation.

`w.lag(value, offset)` looks back and `w.lead(value, offset)` looks ahead. Use a positive safe integer, default 1. Offsets count rows including gaps, regardless of elapsed time. Out-of-range positions give `null`. A missing cell at an existing position keeps its original value, even `undefined`.

## Fill within the partition

`w.forwardFill(value)` uses the nearest earlier known value for a gap. `w.backwardFill(value)` uses the nearest later one. Both retain known cells and return `null` for an unresolved gap. Neither crosses a partition boundary. Keep the raw field for audits. Lead and backward fill can introduce future data into earlier predictions.

## One maximum for every row

For `frame: "whole-partition"` omit `orderBy` and use `w.max(value)`. Every row receives the maximum known value in its partition. An all-null partition gets `null`. In both modes a name collision replaces the old field. All expressions read the same input.

## Limits and failures

The local executor buffers the rows. Empty input yields no rows. Source errors and services carry through. Window expressions belong to this call only. Chain windows to use earlier results. Polars supports ordered windows. Apply `sqrt`, `log`, `exp` or `Time.localDate` to an operand in a separate projection first. A whole-partition maximum needs `Frame.local`.

## TypeScript

Overload 1

```ts
<A extends object, const P extends Projection>(options: OrderedWindow<A, P>): Transform<A, Merge<A, Values<P>>>
```

Overload 2

```ts
<A extends object, const P extends Projection>(options: WholePartition<A, P>): Transform<A, Merge<A, Values<P>>>
```

Overload 3

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, options: OrderedWindow<A, P>): Frame<Merge<A, Values<P>>, E, R>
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
type OrderedWindow<A extends object, P> = Partition<A> & {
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

- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [Did stock fall overnight?](/foldy/docs/examples/frame/window.md)
- [What did the buyer know on day 3?](/foldy/docs/examples/frame/ordered-window.md)

[`Frame.orderBy`](/foldy/docs/reference/frame/Frame.orderBy.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.summarize`](/foldy/docs/reference/frame/Frame.summarize.md) · [`LagWindow`](/foldy/docs/reference/frame/adapter/LagWindow.md) · [`WholePartitionWindow`](/foldy/docs/reference/frame/adapter/WholePartitionWindow.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md) · [`Frame.SortKey`](/foldy/docs/reference/frame/Frame.SortKey.md) · [`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`ExprValue`](/foldy/docs/reference/frame/adapter/ExprValue.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L326)
