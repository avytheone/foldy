# condition.select

`@foldy/frame/selection` · member

Pair a condition with field optics. Filtering happens before projection, so the condition may read columns that will be dropped.

```ts
import { Selection } from "@foldy/frame/selection"
```

`condition: Condition<A>` · [`Condition`](/foldy/docs/reference/frame/selection/Condition.md)

```text
const target = condition.select(x)
plan.pipe(Frame.select(target))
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

Pass the selection to `Frame.select` to apply it to a compatible frame. A field list must be a fixed nonempty tuple. Repeating the same field selects it once. A predicate paired with exactly one field is also a target for `Frame.update`. A positional selection is read-only.

## TypeScript

```ts
<const F extends FieldList>(...fields: F & FixedFields<F>): Matching<A, F>
```

### Supporting types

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
type FixedFields<F extends FieldList> = number extends F["length"] ? never : true extends Types.IsUnion<F> ? never : {
    [I in keyof F]: [
        FieldInput<F[I]>
    ] extends [
        never
    ] ? never : true extends Types.IsUnion<F[I]["name"]> ? never : F[I];
};
```

```ts
type FieldInput<F> = F extends Field<infer S, infer K> ? Pick<S, K> : never;
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

- [Which price tags need changing?](/foldy/docs/examples/frame/optics.md)
- [Analyze in-stock prices](/foldy/docs/examples/stats/offer-prices.md)
- [Stop the series at day 70](/foldy/docs/examples/forecast/week-11.md)

[`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`Matching`](/foldy/docs/reference/frame/selection/Matching.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.update`](/foldy/docs/reference/frame/Frame.update.md) · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L32)
