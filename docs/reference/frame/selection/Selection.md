# Selection

`@foldy/frame/selection` · namespace

Build reusable row and column selections. The same name also describes the pair of row rule and fixed field list in TypeScript.

```ts
import { Selection } from "@foldy/frame/selection"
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
interface Selection<A extends object, F extends FieldList> {
    readonly _tag: "Selection";
    readonly rows: Predicate<A> | Positions;
    readonly fields: F;
}
```

- [`Selection._tag`](/foldy/docs/reference/frame/selection/Selection/#member-_tag) — Identifies a reusable column and row selection.
- [`Selection.fields`](/foldy/docs/reference/frame/selection/Selection/#member-fields) — Nonempty fixed list of field optics. The selection keeps these names in the result.
- [`Selection.rows`](/foldy/docs/reference/frame/selection/Selection/#member-rows) — Predicate or positional selection. Explicit positions can repeat a row and change its order.

[`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`Selection.slice`](/foldy/docs/reference/frame/selection/Selection.slice.md) · [`Selection.takeAt`](/foldy/docs/reference/frame/selection/Selection.takeAt.md)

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

```ts
type Positions = Extract<Address, {
    _tag: "Slice" | "TakeAt";
}>;
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`Selection.slice`](/foldy/docs/reference/frame/selection/Selection.slice.md) · [`Selection.takeAt`](/foldy/docs/reference/frame/selection/Selection.takeAt.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Address`](/foldy/docs/reference/frame/adapter/Address.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L14)
