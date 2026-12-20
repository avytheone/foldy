# field.when

`@foldy/frame` · member

Describe a predicate on the field. The returned function can filter rows or select cells for an update.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md)

```text
const low = x.when(n => n.lt(2))
plan.pipe(Frame.where(low))
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const low: Frame.FieldSelection<"x", number> = x.when(n => n.lt(2))
const plan = data.pipe(Frame.where(low))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"x":1}]
```

## Behavior

The callback receives a column expression and returns a boolean or nullable boolean expression. `Frame.where` drops false and unknown rows. `Frame.update` preserves those rows unmodified.

## TypeScript

```ts
(test: Test<S[K]>): FieldSelection<K, S[K]>
```

### Supporting types

```ts
type Test<V> = (value: Expr<V>) => Expr<boolean | null>;
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

- [Analyze in-stock prices](/foldy/docs/examples/stats/offer-prices.md)
- [Stop the series at day 70](/foldy/docs/examples/forecast/week-11.md)

[`Frame.FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md) · [`selection.over`](/foldy/docs/reference/frame/selection.over.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`Frame.update`](/foldy/docs/reference/frame/Frame.update.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L41)
