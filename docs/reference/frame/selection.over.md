# selection.over

`@foldy/frame` · member

Build a conditional update for the same field that supplied the predicate.

```ts
import { Frame } from "@foldy/frame"
```

`selection: Frame.FieldSelection<K, V>` · [`Frame.FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md)

```text
const low = x.when(n => n.lt(2))
plan.pipe(Frame.derive(low.over(n => n.add(1))))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const low = x.when(n => n.lt(2))
const plan = data.pipe(Frame.derive(low.over(n => n.add(1))))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":2},{"x":3}]
```

## Behavior

The change receives a field expression. Return an expression compatible with that field’s decoded type. The original value remains when the predicate is false or unknown. Every other field survives and empty input stays empty. The plan retains the source’s errors and services.

## TypeScript

```ts
(change: Change<V>): FieldUpdate<K, V>
```

### Supporting types

```ts
type Change<V, Out extends V = V> = (value: Expr<V>) => Expr<Out>;
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`field.when`](/foldy/docs/reference/frame/field.when.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.update`](/foldy/docs/reference/frame/Frame.update.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L28)
