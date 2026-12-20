# Selection.where

`@foldy/frame/selection` · function

Prepare a reusable condition on the schema’s decoded fields, or adapt an existing one-field predicate.

```ts
import { Selection } from "@foldy/frame/selection"
```

```text
Selection.where(Row, $ => $.x.gt(0))
Selection.where(x.when(n => n.gt(0)))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Selection } from "@foldy/frame/selection"

const Row = Schema.Struct({ x: Schema.Number }).pipe(Selection.withOptics)
const x = Row.optic($ => $.x)
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const condition = Selection.where(Row, $ => $.x.gt(1))
const plan = data.pipe(Frame.select(condition.select(x)))
const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":3}]
```

## Behavior

The schema form requires the full decoded shape at the point of use. The field form requires only that one field. Neither validates data. Supply a predicate returning a boolean expression, possibly nullable. False and unknown do not match.

Pass the selection to `Frame.select` to apply it to a compatible frame. A field list must be a fixed nonempty tuple. Repeating the same field selects it once. A predicate paired with exactly one field is also a target for `Frame.update`. A positional selection is read-only.

## TypeScript

Overload 1

```ts
<K extends string, V>(test: FieldSelection<K, V>): Condition<Readonly<Record<K, V>>>
```

Overload 2

```ts
<A extends object>(schema: Schema.Schema<A>, test: Predicate<A>): Condition<A>
```

### Supporting types

```ts
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

- [Which price tags need changing?](/foldy/docs/examples/frame/optics.md)
- [Analyze in-stock prices](/foldy/docs/examples/stats/offer-prices.md)
- [Stop the series at day 70](/foldy/docs/examples/forecast/week-11.md)

[`Condition`](/foldy/docs/reference/frame/selection/Condition.md) · [`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L40)
