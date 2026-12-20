# Frame.select

`@foldy/frame` · function

Define the entire output row with a projection, a list of field optics or a reusable selection.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.select(plan, $ => ({ value: $.n }))
plan.pipe(Frame.select($ => ({ value: $.n })))
```

Result `Frame<ProjectedRow, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ id: 1, n: 5, note: "test" }])
const plan = Frame.select(source, $ => ({
  key: $.id,
  double: $.n.mul(2),
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ id: 1, n: 5, note: "test" }])
const plan = source.pipe(Frame.select($ => ({
  key: $.id,
  double: $.n.mul(2),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"key":1,"double":10}]
```

## What survives?

A builder receives expressions for the current fields. Its object keys become output column names. A key can rename a column, compute a value or wrap a constant with `Frame.literal`. All expressions read the same input. A later step can only access the returned keys.

Passing field optics directly retains their original names and types. Repeating a field keeps it once. A `Selection` applies its predicate or positions first. Positions may reorder or repeat rows. With a plain projection, one input row gives one output row, including when a value is missing.

## Limits and failures

The shape of a projection is available even for zero rows. A local projection can run incrementally. Polars rejects an empty projection. A foreign expression fails scope validation. No new services are added, but errors from computing the projected expressions can surface when read.

## TypeScript

Overload 1

```ts
<A extends object, const P extends Projection>(build: Build<A, P>): Transform<A, Values<P>>
```

Overload 2

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Frame<Values<P>, E, R>
```

Overload 3

```ts
<B extends object, F extends FieldList>(selection: Selection<B, F>): <A extends B & RequiredFields<F>, E, R>(self: Frame<A, E, R>) => Frame<Selected<A, F>, E, R>
```

Overload 4

```ts
<B extends object, F extends FieldList, A extends B & RequiredFields<F>, E, R>(self: Frame<A, E, R>, selection: Selection<B, F>): Frame<Selected<A, F>, E, R>
```

Overload 5

```ts
<const F extends FieldList>(...fields: F & FixedFields<F>): <A extends RequiredFields<F>, E, R>(self: Frame<A, E, R>) => Frame<Selected<A, F>, E, R>
```

Overload 6

```ts
<const F extends FieldList, A extends RequiredFields<F>, E, R>(self: Frame<A, E, R>, ...fields: F & FixedFields<F>): Frame<Selected<A, F>, E, R>
```

### Supporting types

```ts
type Projection<P extends ExprPhase = "row"> = {
    readonly [column: string]: Expr<unknown, P>;
    readonly [column: symbol]: never;
};
```

```ts
type Build<A extends object, P> = (fields: Fields<A>) => P;
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

```ts
type FieldList = NonEmpty<FieldRef>;
```

```ts
type NonEmpty<A> = readonly [
    A,
    ...ReadonlyArray<A>
];
```

```ts
type FieldRef = {
    readonly name: string;
};
```

```ts
type RequiredFields<F extends FieldList> = Types.UnionToIntersection<FieldInput<F[number]>> & object;
```

```ts
type FieldInput<F> = F extends Field<infer S, infer K> ? Pick<S, K> : never;
```

```ts
type Selected<A, F extends FieldList> = Readonly<Pick<A, Extract<F[number]["name"], keyof A>>>;
```

```ts
type FixedFields<F extends FieldList> = number extends F["length"] ? never : true extends Types.IsUnion<F> ? never : {
    [I in keyof F]: [
        FieldInput<F[I]>
    ] extends [
        never
    ] ? never : true extends Types.IsUnion<F[I]["name"]> ? never : F[I];
};
```

### Other import paths

- `import type { select } from "@foldy/frame/adapter"` · `typeof select`

## See also

- [Filter rows and compute a column](/foldy/docs/transform-rows.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What did the count miss?](/foldy/docs/examples/frame/outer-reconciliation.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)

[`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.literal`](/foldy/docs/reference/frame/Frame.literal.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`ExprValue`](/foldy/docs/reference/frame/adapter/ExprValue.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Selection`](/foldy/docs/reference/frame/selection/Selection.md) · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L182)
