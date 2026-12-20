# Frame.FieldSelection

`@foldy/frame` · type

A callable test on one field. Apply it to `$` inside a builder for a fresh predicate, or pass it directly to `Frame.where` in a pipeline.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.FieldSelection`

## TypeScript

```ts
interface FieldSelection<K extends string, V> {
    (fields: Column<K, V>): Expr<boolean | null>;
    readonly over: (change: Change<V>) => FieldUpdate<K, V>;
}
```

- [`Frame.FieldSelection.over`](/foldy/docs/reference/frame/Frame.FieldSelection/#member-over) — Build a conditional update for the same field that supplied the predicate. [Example](/foldy/docs/reference/frame/selection.over.md)

[`selection.over`](/foldy/docs/reference/frame/selection.over.md)

### Supporting types

```ts
type Column<K extends string, V> = Readonly<Record<K, Expr<V>>>;
```

```ts
type Change<V, Out extends V = V> = (value: Expr<V>) => Expr<Out>;
```

### Other import paths

- `import type { FieldSelection } from "@foldy/frame/adapter"` · `FieldSelection`
- `import type { FieldSelection } from "@foldy/frame/selection"` · `FieldSelection`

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

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`field.when`](/foldy/docs/reference/frame/field.when.md) · [`Frame.where`](/foldy/docs/reference/frame/Frame.where.md) · [`Frame.countWhere`](/foldy/docs/reference/frame/Frame.countWhere.md) · [`selection.over`](/foldy/docs/reference/frame/selection.over.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L26)
