# fingerprint

`@foldy/stats/adapter` · function

Compute a portable drift check over declared field names, scoped feature expressions and optional response, exposure, order and configuration. It checks names and expression structure. Schema internals and application units are outside this check.

```ts
import { fingerprint } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Schema } from "effect"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { fingerprint } from "@foldy/stats/adapter"

const { scope, fields } = rowExpressionScope<{ x: number }>()
const formula = (factor: number) => fingerprint(
  { scope, entries: [["size", fields.x.mul(factor)]] },
  { x: Schema.Number }, {}, {},
)
console.log(JSON.stringify([formula(1) === formula(1), formula(1) === formula(2)]))
```

Expected output

```json
[true,false]
```

## Behavior

Provide disjoint input maps and use a single expression scope. Undeclared fields, invalid order keys or expressions outside the allowed row scope throw `InvalidArgument`. This check cannot establish snapshot authenticity.

## TypeScript

```ts
({ scope, entries }: ScopedColumns, requires: ColumnSchemas, trainOnly: ColumnSchemas, extra: { readonly response?: Frame.Expr<unknown>; readonly exposure?: Frame.Expr<unknown> | undefined; readonly rowOrder?: readonly string[]; readonly configuration?: object; }): string
```

## See also

- [Statistical models](/foldy/docs/statistical-models.md)

[`codec`](/foldy/docs/reference/stats/adapter/codec.md) · [`declaration`](/foldy/docs/reference/stats/adapter/declaration.md) · [`ScopedColumns`](/foldy/docs/reference/frame/adapter/ScopedColumns.md) · [`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`Frame`](/foldy/docs/reference/frame/Frame.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/declaration.ts#L71)
