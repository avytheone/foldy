# Frame.Fields

`@foldy/frame` · type

Map the string keys of a row type to expressions. The builder’s `$` has this type.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Fields`

## TypeScript

```ts
type Fields<A extends object> = {
    readonly [K in FieldName<A>]-?: FieldExpr<A[K]>;
};
```

### Supporting types

```ts
type FieldName<A> = Extract<keyof A, string>;
```

```ts
type FieldExpr<A> = Expr<A> & (NonNullable<A> extends object ? NonNullable<A> extends ReadonlyArray<unknown> ? unknown : {
    readonly [K in Exclude<FieldName<NonNullable<A>>, keyof Expr<unknown>>]-?: FieldExpr<NonNullable<A>[K] | (A & (null | undefined))>;
} : unknown);
```

### Other import paths

- `import type { Fields } from "@foldy/frame/adapter"` · `Fields`
- `import type { Fields } from "@foldy/frame/selection"` · `Fields`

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

An optional property still has an expression. Its value may be undefined. Nested object properties inherit missing parents. Arrays have no nested field access. Nested names that coincide with expression methods are excluded. `$` is a proxy, so name fields explicitly instead of spreading it.

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/expr.ts#L204)
