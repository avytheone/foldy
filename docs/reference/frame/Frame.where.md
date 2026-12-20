# Frame.where

`@foldy/frame` · function

Keep only rows for which a predicate evaluates to true. The row type stays the same.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.where(plan, $ => $.n.gt(0))
plan.pipe(Frame.where($ => $.n.gt(0)))
```

Result `Frame<A, E, R>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ n: 0 }, { n: null }, { n: 5 }])
const plan = source.pipe(Frame.where($ => $.n.gt(0)))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

const source = Frame.fromRows([{ n: 0 }, { n: null }, { n: 5 }])
const plan = Frame.where(source, $ => $.n.gt(0))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"n":5}]
```

## Build the predicate

The builder runs when the step is attached to a frame. It receives `Frame.Fields<A>` and returns a row expression. Write `$.n.gt(0)`. A JavaScript comparison would run once on the expression object. To share a rule between different row shapes, declare a `Frame.Filter` or use the pipeable form with a field condition or `Selection.where`.

## Behavior

False and unknown answers both drop the row. `$.n.isNull()` matches null, undefined and absent values. `$.n.isNotNull()` can remove those rows but does not narrow the output type. Use `Frame.requireValues` for narrowing. Empty input stays empty. Retained rows keep their order.

## Limits and failures

No new service is required. Local filtering can emit matches incrementally. Polars can translate supported predicates. Reusing an expression from another scope can produce `Frame.InvalidPlan`. To guard a partial calculation, use `Frame.ifElse` instead of relying on short-circuit evaluation of `expr.and`.

## TypeScript

Overload 1

```ts
<K extends string, V>(rule: FieldSelection<K, V>): <A extends Record<K, V>, E, R>(self: Frame<A, E, R>) => Frame<A, E, R>
```

Overload 2

```ts
<A extends object>(rule: Condition<A>): <B extends A, E, R>(self: Frame<B, E, R>) => Frame<B, E, R>
```

Overload 3

```ts
<A extends object>(rule: Predicate<A>): Transform<A>
```

Overload 4

```ts
<A extends object>(rule: NamedFilter<A>): <B extends A, E, R>(self: Frame<B, E, R>) => Frame<B, E, R>
```

Overload 5

```ts
<A extends object, E, R>(self: Frame<A, E, R>, rule: Predicate<A>): Frame<A, E, R>
```

Overload 6

```ts
<A extends object, B extends A, E, R>(self: Frame<B, E, R>, rule: NamedFilter<A>): Frame<B, E, R>
```

### Supporting types

```ts
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

### Other import paths

- `import type { where } from "@foldy/frame/adapter"` · `typeof where`

## See also

- [Filter rows and compute a column](/foldy/docs/transform-rows.md)

- [Which records are running low?](/foldy/docs/examples/frame/shelf.md)
- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [Clean up the catalog](/foldy/docs/examples/frame/catalog.md)

[`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`expr.isNull`](/foldy/docs/reference/frame/expr.isNull.md) · [`Frame.FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`Condition`](/foldy/docs/reference/frame/selection/Condition.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.Transform`](/foldy/docs/reference/frame/Frame.Transform.md) · [`NamedFilter`](/foldy/docs/reference/frame/adapter/NamedFilter.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L152)
