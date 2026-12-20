# field.read

`@foldy/frame` · member

Read the property from a record or take its expression from a row builder. The result type follows the actual argument.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md)

```text
x.read(row)
Frame.select(plan, $ => ({ value: x.read($) }))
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

Only the chosen property is required. Row access returns the value unchanged, including null. Reading `$` builds the expression for that scope. Reuse the optic across queries and read it again inside each builder.

## TypeScript

```ts
<T extends ReadSource<K, S[K]>>(source: T): T[K]
```

### Supporting types

```ts
type ReadSource<K extends string, V> = Readonly<Record<K, V | Expr<V>>> | (Expr<Readonly<Record<K, V>> | null | undefined> & Column<K, V | null | undefined>);
```

```ts
type Column<K extends string, V> = Readonly<Record<K, Expr<V>>>;
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`Frame.select`](/foldy/docs/reference/frame/Frame.select.md) · [`field.lens`](/foldy/docs/reference/frame/field.lens.md) · [`Frame.Fields`](/foldy/docs/reference/frame/Frame.Fields.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L37)
