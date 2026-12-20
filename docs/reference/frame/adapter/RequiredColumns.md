# RequiredColumns

`@foldy/frame/adapter` · type

Derive a required object from a schema dictionary using each schema’s `Type`. A nullable schema gives a required property whose value can be null.

```ts
import type { RequiredColumns } from "@foldy/frame/adapter"
```

## TypeScript

```ts
type RequiredColumns<C extends ColumnSchemas> = {
    readonly [K in keyof C]: C[K]["Type"];
};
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

[`ColumnSchemas`](/foldy/docs/reference/frame/adapter/ColumnSchemas.md) · [`Frame.Filter`](/foldy/docs/reference/frame/Frame.Filter.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/frame.ts#L131)
