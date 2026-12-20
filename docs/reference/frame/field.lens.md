# field.lens

`@foldy/frame` · member

An Effect `Optic.Lens` for getting, replacing or modifying the property on a decoded record in memory.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md)

```text
x.lens.get(row)
x.lens.replace(8, row)
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Schema } from "effect"
import { Frame } from "@foldy/frame"

const Row = Schema.Struct({ x: Schema.Number })
const x = Frame.field(Row, "x")
const record = { x: 1 }
const next = x.lens.replace(8, record)
console.log(JSON.stringify([x.name, x.lens.get(record), x.read(next)]))
```

Expected output

```json
["x",1,8]
```

## Behavior

Lens replacement produces a new record without schema validation. Use `field.over` for an operation that must be represented in a query plan. A general JavaScript function on a lens cannot automatically become an executor expression.

## TypeScript

```ts
Optic.Lens<S, S[K]>
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

- [Which price tags need changing?](/foldy/docs/examples/frame/optics.md)

[`Frame.vary`](/foldy/docs/reference/frame/Frame.vary.md) · [`field.read`](/foldy/docs/reference/frame/field.read.md) · [`field.over`](/foldy/docs/reference/frame/field.over.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L35)
