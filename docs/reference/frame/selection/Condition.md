# Condition

`@foldy/frame/selection` · type

A callable row predicate with a `select` method. Its type parameter specifies what the input must contain.

```ts
import type { Condition } from "@foldy/frame/selection"
```

## TypeScript

```ts
interface Condition<A extends object> {
    (fields: Fields<A>): Expr<boolean | null>;
    readonly select: SelectFields<A, true>;
}
```

- [`Condition.select`](/foldy/docs/reference/frame/selection/Condition/#member-select) — Pair a condition with field optics. Filtering happens before projection, so the condition may read columns that will be dropped. [Example](/foldy/docs/reference/frame/selection/condition.select.md)

[`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md)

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

[`Selection.where`](/foldy/docs/reference/frame/selection/Selection.where.md) · [`condition.select`](/foldy/docs/reference/frame/selection/condition.select.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`SelectFields`](/foldy/docs/reference/frame/selection/SelectFields.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/selection.ts#L30)
