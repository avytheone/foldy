# Frame.update

`@foldy/frame` · function

Update exactly one field on matching rows. Use a field predicate or a condition paired with one field.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.update(plan, target, n => n.add(1))
plan.pipe(Frame.update(target, n => n.add(1)))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

### In a pipe

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const target = Selection.where(Row, $ => $.x.lt(2)).select(x)
const plan = data.pipe(Frame.update(target, n => n.add(1)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Direct call

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const target = Selection.where(Row, $ => $.x.lt(2)).select(x)
const plan = Frame.update(data, target, n => n.add(1))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

### Expected output of either program

```json
[{"x":2},{"x":3}]
```

## Behavior

The change receives a field expression. Return an expression compatible with that field’s decoded type. The original value remains when the predicate is false or unknown. Every other field survives and empty input stays empty. The plan retains the source’s errors and services.

Use `Frame.derive` for unconditional changes. A positional or multi-column target is rejected by TypeScript. Bypassing the types can cause a synchronous `TypeError` during construction. Executor support follows the generated conditional expression.

## TypeScript

Overload 1

```ts
<B extends object, K extends string, V>(target: UpdateTarget<B, K, V>, change: Change<NoInfer<V>>): <A extends B & Record<K, V>, E, R>(self: Frame<A, E, R>) => Frame<Updated<A, K, V>, E, R>
```

Overload 2

```ts
<B extends object, K extends string, V, A extends B & Record<K, V>, E, R>(self: Frame<A, E, R>, target: UpdateTarget<B, K, V>, change: Change<NoInfer<V>>): Frame<Updated<A, K, V>, E, R>
```

### Supporting types

```ts
type UpdateTarget<B extends object, K extends string, V> = FieldSelection<K, V> | Matching<B, readonly [
    Focus<K, V>
]>;
```

```ts
type Focus<K extends string, V> = {
    readonly name: K;
    readonly over: FieldSelection<K, V>["over"];
};
```

```ts
type Change<V> = Parameters<FieldSelection<string, V>["over"]>[0];
```

```ts
type Updated<A, K extends string, V> = Derived<A, Readonly<Record<K, Expr<V>>>>;
```

```ts
type Derived<A, P> = Omit<A, keyof P> & Values<P>;
```

```ts
type Values<P> = {
    readonly [K in keyof P]: ExprValue<P[K]>;
};
```

### Other import paths

- `import type { update } from "@foldy/frame/adapter"` · `typeof update`

## See also

- [Field optics and selections](/foldy/docs/optics.md)

- [Which price tags need changing?](/foldy/docs/examples/frame/optics.md)

[`field.when`](/foldy/docs/reference/frame/field.when.md) · [`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md) · [`Matching`](/foldy/docs/reference/frame/selection/Matching.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md) · [`ExprValue`](/foldy/docs/reference/frame/adapter/ExprValue.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L229)
