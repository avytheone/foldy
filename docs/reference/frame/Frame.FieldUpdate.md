# Frame.FieldUpdate

`@foldy/frame` · type

A callable projection that replaces field `K`. `V` describes its original type. `Out` defaults to `V` and can narrow it. The `field` property names the target.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.FieldUpdate`

## TypeScript

```ts
interface FieldUpdate<K extends string, V, Out extends V = V> {
    (fields: Column<K, V>): Column<K, Out>;
    readonly field: K;
}
```

- [`Frame.FieldUpdate.field`](/foldy/docs/reference/frame/Frame.FieldUpdate/#member-field) — Literal name of the one field replaced by this projection.

### Supporting types

```ts
type Column<K extends string, V> = Readonly<Record<K, Expr<V>>>;
```

### Other import paths

- `import type { FieldUpdate } from "@foldy/frame/adapter"` · `FieldUpdate`
- `import type { FieldUpdate } from "@foldy/frame/selection"` · `FieldUpdate`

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

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`field.over`](/foldy/docs/reference/frame/field.over.md) · [`selection.over`](/foldy/docs/reference/frame/selection.over.md) · [`Frame.derive`](/foldy/docs/reference/frame/Frame.derive.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L20)
