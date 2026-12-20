# Frame.derive

`@foldy/frame` · function

Add or replace columns while keeping every input row and all other fields.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.derive(plan, $ => ({ total: $.n.mul($.price) }))
plan.pipe(Frame.derive($ => ({ total: $.n.mul($.price) })))
```

Result `Frame<Omit<A, keyof Added> & Added, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ n: 2, price: 5 }])
const plan = source.pipe(Frame.derive($ => ({
  price: $.price.add(1),
  total: $.price.mul($.n),
})))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ n: 2, price: 5 }])
const plan = Frame.derive(source, $ => ({
  price: $.price.add(1),
  total: $.price.mul($.n),
}))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"n":2,"price":6,"total":10}]
```

## One step sees one input

The keys of the returned object name new columns. Each expression sees only fields from before this step. If you replace `price` and compute `total` in the same call, `total` still sees the old price. Chain two calls to use the replacement in the calculation. The original plan can still be read independently.

## Behavior

The type of a replaced field comes from its new expression. Nullable multiplication gives a nullable total. Use `expr.fillNull` only if a replacement is meaningful. A pipeline also accepts `field.over` for a type-preserving update. To change only the rows matching a condition use `Frame.update`.

Empty input stays empty. This lazy step preserves source errors and requirements. Local execution is incremental. Polars checks the selected operators and input types. An invalid arithmetic input can still fail at execution.

## TypeScript

Overload 1

```ts
<K extends string, V, Out extends V>(build: FieldUpdate<K, V, Out>): <A extends Record<K, V>, E, R>(self: Frame<A, E, R>) => Frame<Derived<A, Readonly<Record<K, Expr<Out>>>>, E, R>
```

Overload 2

```ts
<A extends object, const P extends Projection>(build: Build<A, P>): Transform<A, Derived<A, P>>
```

Overload 3

```ts
<A extends object, E, R, const P extends Projection>(self: Frame<A, E, R>, build: Build<A, P>): Frame<Derived<A, P>, E, R>
```

### Supporting types

```ts
type Derived<A, P> = Omit<A, keyof P> & Values<P>;
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

```ts
type Projection<P extends ExprPhase = "row"> = {
    readonly [column: string]: Expr<unknown, P>;
    readonly [column: symbol]: never;
};
```

```ts
type Build<A extends object, P> = (fields: Fields<A>) => P;
```

### Other import paths

- `import type { derive } from "@foldy/frame/adapter"` · `typeof derive`

## See also

- [Filter rows and compute a column](/foldy/docs/transform-rows.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [What was the price at the till?](/foldy/docs/examples/quality/prices-at-sale.md)
- [How much will the order cost?](/foldy/docs/examples/frame/restock.md)

[`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.update`](/foldy/docs/reference/frame/Frame.update.md) · [`field.over`](/foldy/docs/reference/frame/field.over.md) · [`Frame.ifElse`](/foldy/docs/reference/frame/Frame.ifElse.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`ExprValue`](/foldy/docs/reference/frame/adapter/ExprValue.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L215)
