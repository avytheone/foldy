# Text

`@foldy/frame` · namespace

Build text expressions for columns and summaries. Call these functions on the expression for a field.

```ts
import { Text } from "@foldy/frame"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Frame, Text } from "@foldy/frame"

const rows = Frame.fromRows([{ sku: " ß " }, { sku: " " }, { sku: null }])
const plan = rows.pipe(Frame.select($ => {
  const clean = Text.trim($.sku)
  return { upper: Text.upper(clean), lower: Text.lower(clean) }
}))
console.log(JSON.stringify(await Effect.runPromise(Frame.collect(plan).pipe(Effect.provide(Frame.local)))))
```

Expected output

```json
[{"upper":"SS","lower":"ß"},{"upper":"","lower":""},{"upper":null,"lower":null}]
```

## TypeScript

[`Text.trim`](/foldy/docs/reference/frame/Text.trim.md) · [`Text.upper`](/foldy/docs/reference/frame/Text.upper.md) · [`Text.lower`](/foldy/docs/reference/frame/Text.lower.md)

## See also

- [Expressions](/foldy/docs/expressions.md)

[`Text.trim`](/foldy/docs/reference/frame/Text.trim.md) · [`Text.upper`](/foldy/docs/reference/frame/Text.upper.md) · [`Text.lower`](/foldy/docs/reference/frame/Text.lower.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/text.ts#L1)
