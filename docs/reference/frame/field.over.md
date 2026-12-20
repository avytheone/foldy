# field.over

`@foldy/frame` · member

Build an unconditional single-column update for `Frame.derive`. The rest of the input row survives.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md)

```text
plan.pipe(Frame.derive(x.over(n => n.add(1))))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const raise: Frame.FieldUpdate<"x", number> = x.over(n => n.add(1))
const plan = data.pipe(Frame.derive(raise))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":2},{"x":4}]
```

## Behavior

The callback transforms the current field expression. Its output can narrow the field, for instance by filling null. To change to an unrelated type, return a named column from a regular `Frame.derive` builder.

## TypeScript

```ts
<Out extends S[K]>(change: Change<S[K], Out>): FieldUpdate<K, S[K], Out>
```

### Supporting types

```ts
type Change<V, Out extends V = V> = (value: Expr<V>) => Expr<Out>;
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md) · [`selection.over`](/foldy/docs/reference/frame/selection.over.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L39)
