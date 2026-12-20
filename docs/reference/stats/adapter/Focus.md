# Focus

`@foldy/stats/adapter` · type

Constrain a field by the value returned from its lens. Overloads use this type to reject incompatible roles before a frame is available.

```ts
import type { Focus } from "@foldy/stats/adapter"
```

## TypeScript

```ts
interface Focus<V> extends FieldReader<(source: never) => unknown> {
    readonly lens: {
        readonly get: (row: never) => V;
    };
}
```

```ts
name: string
read: (source: never) => unknown
```

- [`Focus.name`](/foldy/docs/reference/stats/adapter/Focus/#member-name) — Literal field name used to infer the minimum input row.
- [`Focus.lens`](/foldy/docs/reference/stats/adapter/Focus/#member-lens) — The getter’s output type describes the decoded cell. Preserve the concrete `Frame.Field` to read a record with its lens.
- [`Focus.read`](/foldy/docs/reference/stats/adapter/Focus/#member-read) — A concrete field supplies the selector. Within a query, calling it on the current fields binds a fresh expression.

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Schema } from "effect"
import { Frame } from "@foldy/frame"
import { Stats } from "@foldy/stats"
import type { FieldReader, FieldRow, Focus, OlsFields } from "@foldy/stats/adapter"

const Row = Schema.Struct({ x: Schema.Number, y: Schema.Number })
const x = Frame.field(Row, "x") satisfies Focus<number>
const y = Frame.field(Row, "y") satisfies FieldReader<(fields: Frame.Fields<typeof Row.Type>) => Frame.Expr<number>>
type Input = FieldRow<typeof x | typeof y>
const options: OlsFields<typeof y, { size: typeof x }> = {
  response: y, predictors: { size: x },
}
const data = Frame.fromRows<Input>([
  { x: 1, y: 3 }, { x: 2, y: 4 }, { x: 3, y: 6 },
])
const fit = await Effect.runPromise(data.pipe(
  Stats.ols(options), Effect.provide(Frame.local),
))
console.log(JSON.stringify(fit.n))
```

Expected output

```json
3
```

## See also

- [Field optics and selections](/foldy/docs/optics.md)

[`FieldReader`](/foldy/docs/reference/stats/adapter/FieldReader.md) · [`FieldRow`](/foldy/docs/reference/stats/adapter/FieldRow.md) · [`Frame.field`](/foldy/docs/reference/frame/Frame.field.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L40)
