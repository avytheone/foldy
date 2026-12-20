# SelectFields

`@foldy/frame/selection` · type

The callable type behind `.select`. A true `Filtered` parameter produces `Matching` and a false one produces a read-only positional selection.

```ts
import type { SelectFields } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface SelectFields<A extends object, Filtered extends boolean> {
    <const F extends FieldList>(...fields: F & FixedFields<F>): Filtered extends true ? Matching<A, F> : Selection<A, F>;
}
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

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import {
  Selection, type WithOptics, type Condition, type SelectFields, type Matching,
} from "@foldy/frame/selection"

const fields = { stock: Schema.Number }
const Row: WithOptics<typeof fields> =
  Schema.Struct(fields).pipe(Selection.withOptics)
type Row = typeof Row.Type
const stock = Row.optic($ => $.stock)
const low: Condition<Row> = Selection.where(Row, $ => $.stock.lt(2))
const choose: SelectFields<Row, true> = low.select
const target: Matching<Row, readonly [typeof stock]> = choose(stock)

const read = Frame.fromRows([{ stock: 1 }, { stock: 4 }]).pipe(
  Frame.update(target, n => n.add(2)), Frame.collect,
  Effect.provide(Frame.local),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"stock":3},{"stock":4}]
```

## Behavior

Pass the selection to `Frame.select` to apply it to a compatible frame. A field list must be a fixed nonempty tuple. Repeating the same field selects it once. A predicate paired with exactly one field is also a target for `Frame.update`. A positional selection is read-only.

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Selection`](/foldy/docs/reference/frame/selection/Selection.md) · [`Matching`](/foldy/docs/reference/frame/selection/Matching.md) · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L26)
