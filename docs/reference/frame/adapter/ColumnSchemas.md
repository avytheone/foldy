# ColumnSchemas

`@foldy/frame/adapter` · type

A map from required column names to Effect schemas. Declarations use their decoded types. They still rely on the source to validate input data.

```ts
import type { ColumnSchemas } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type ColumnSchemas = Readonly<Record<string, Schema.Constraint>>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Schema } from "effect"
import type { ColumnSchemas, RequiredColumns } from "@foldy/frame/adapter"

const fields = { n: Schema.NumberFromString } satisfies ColumnSchemas
const row: RequiredColumns<typeof fields> = { n: 3 }
console.log(JSON.stringify(row))
```

Expected output

```json
{"n":3}
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`RequiredColumns`](/foldy/docs/reference/frame/adapter/RequiredColumns.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md) · [`Stats.Ols`](/foldy/docs/reference/stats/Stats.Ols-model.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L130)
