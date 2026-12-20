# Frame.Field

`@foldy/frame` · type

A field optic for a property `K` of row `S`. Carries the key and an Effect lens, and can build typed row expressions.

```ts
import type { Frame } from "@foldy/frame"
```

`Frame.Field`

## TypeScript

```ts
interface Field<S extends object, K extends keyof S & string> {
    readonly name: K;
    readonly lens: Optic.Lens<S, S[K]>;
    readonly read: <T extends ReadSource<K, S[K]>>(source: T) => T[K];
    readonly over: <Out extends S[K]>(change: Change<S[K], Out>) => FieldUpdate<K, S[K], Out>;
    readonly when: (test: Test<S[K]>) => FieldSelection<K, S[K]>;
}
```

- [`Frame.Field.name`](/foldy/docs/reference/frame/Frame.Field-type/#member-name) — The literal key of a field optic. Pass it to operations taking names, especially when extracting reusable keys. [Example](/foldy/docs/reference/frame/field.name.md)
- [`Frame.Field.read`](/foldy/docs/reference/frame/Frame.Field-type/#member-read) — Read the property from a record or take its expression from a row builder. The result type follows the actual argument. [Example](/foldy/docs/reference/frame/field.read.md)
- [`Frame.Field.lens`](/foldy/docs/reference/frame/Frame.Field-type/#member-lens) — An Effect `Optic.Lens` for getting, replacing or modifying the property on a decoded record in memory. [Example](/foldy/docs/reference/frame/field.lens.md)
- [`Frame.Field.over`](/foldy/docs/reference/frame/Frame.Field-type/#member-over) — Build an unconditional single-column update for `Frame.derive`. The rest of the input row survives. [Example](/foldy/docs/reference/frame/field.over.md)
- [`Frame.Field.when`](/foldy/docs/reference/frame/Frame.Field-type/#member-when) — Describe a predicate on the field. The returned function can filter rows or select cells for an update. [Example](/foldy/docs/reference/frame/field.when.md)

[`field.name`](/foldy/docs/reference/frame/field.name.md) · [`field.lens`](/foldy/docs/reference/frame/field.lens.md) · [`field.read`](/foldy/docs/reference/frame/field.read.md) · [`field.over`](/foldy/docs/reference/frame/field.over.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md)

### Supporting types

```ts
type ReadSource<K extends string, V> = Readonly<Record<K, V | Expr<V>>> | (Expr<Readonly<Record<K, V>> | null | undefined> & Column<K, V | null | undefined>);
```

```ts
type Column<K extends string, V> = Readonly<Record<K, Expr<V>>>;
```

```ts
type Change<V, Out extends V = V> = (value: Expr<V>) => Expr<Out>;
```

```ts
type Test<V> = (value: Expr<V>) => Expr<boolean | null>;
```

### Other import paths

- `import type { Field } from "@foldy/frame/adapter"` · `Field`
- `import type { Field } from "@foldy/frame/selection"` · `Field`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x: Frame.Field<typeof Row.Type, "x"> = Frame.field(Row, "x")
const data = Frame.fromRows([{ x: 1 }, { x: 3 }])
const plan = data.pipe(Frame.select($ => ({ value: x.read($) })))

const read = Frame.collect(plan).pipe(Effect.provide(Frame.local))
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
[{"value":1},{"value":3}]
```

## Behavior

Pick one required scalar property of a decoded Effect struct. A nullable value is fine. An optional property, a nested object or a union of possible property names cannot identify one writable column. The schema describes types here. It does not decode or revalidate replacements.

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`field.name`](/foldy/docs/reference/frame/field.name.md) · [`field.lens`](/foldy/docs/reference/frame/field.lens.md) · [`field.read`](/foldy/docs/reference/frame/field.read.md) · [`field.over`](/foldy/docs/reference/frame/field.over.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md) · [`Frame.FieldUpdate`](/foldy/docs/reference/frame/Frame.FieldUpdate.md) · [`Frame.FieldSelection`](/foldy/docs/reference/frame/Frame.FieldSelection.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L32)
