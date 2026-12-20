# Matching

`@foldy/frame/selection` · type

A selection whose rows are chosen by a predicate. With exactly one field this is a valid update target.

```ts
import type { Matching } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface Matching<A extends object, F extends FieldList> extends Selection<A, F> {
    readonly rows: Predicate<A>;
}
```

```ts
_tag: "Selection"
fields: F
```

- [`Matching._tag`](/foldy/docs/reference/frame/selection/Matching/#member-_tag) — Identifies a reusable column and row selection.
- [`Matching.fields`](/foldy/docs/reference/frame/selection/Matching/#member-fields) — Nonempty fixed list of field optics. The selection keeps these names in the result.
- [`Matching.rows`](/foldy/docs/reference/frame/selection/Matching/#member-rows) — Predicate that matches a particular row at most once. A one-field match can be used with `Frame.update`.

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
type Predicate<A extends object> = (fields: Fields<A>) => Expr<boolean | null>;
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

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Condition`](/foldy/docs/reference/frame/selection/Condition.md) · [`Frame.update`](/foldy/docs/reference/frame/Frame.update.md) · [`Selection`](/foldy/docs/reference/frame/selection/Selection.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L21)
