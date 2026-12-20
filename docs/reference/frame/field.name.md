# field.name

`@foldy/frame` · member

The literal key of a field optic. Pass it to operations taking names, especially when extracting reusable keys.

```ts
import { Frame } from "@foldy/frame"
```

`field: Frame.Field<S, K>` · [`Frame.Field`](/foldy/docs/reference/frame/Frame.Field-type.md)

```text
Frame.requireValues(x.name)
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

## TypeScript

```ts
K
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`Frame.field`](/foldy/docs/reference/frame/Frame.field.md) · [`Frame.distinct`](/foldy/docs/reference/frame/Frame.distinct.md) · [`Frame.requireValues`](/foldy/docs/reference/frame/Frame.requireValues.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/field.ts#L33)
