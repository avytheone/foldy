# Frame.field

`@foldy/frame` · function

Focus on one column before choosing a data source. Use the same field to read records, build expressions or select columns.

```ts
import { Frame } from "@foldy/frame"
```

```text
Frame.field(Row, "x")
```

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

## TypeScript

```ts
<C extends Schema.Struct.Fields, const K extends ScalarKey<Schema.Struct.Type<C>>>(schema: Schema.Struct<C>, ...key: SingleKey<K>): Field<Schema.Struct.Type<C>, K>
```

### Supporting types

```ts
type ScalarKey<S> = {
    [K in keyof S]-?: {} extends Pick<S, K> ? never : S[K] extends Literal ? K : never;
}[keyof S] & string;
```

```ts
type SingleKey<K> = [
    name: K
] & (K extends unknown ? [
    name: K
] : never);
```

### Other import paths

- `import type { field } from "@foldy/frame/adapter"` · `typeof field`

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md) · [`Selection.withOptics`](/foldy/docs/reference/frame/selection/Selection.withOptics.md) · [`field.read`](/foldy/docs/reference/frame/field.read.md) · [`field.when`](/foldy/docs/reference/frame/field.when.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L53)
