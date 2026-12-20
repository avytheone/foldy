# Text.upper

`@foldy/frame` · function

Convert text to uppercase. Distinct input keys can become equal.

```ts
import { Text } from "@foldy/frame"
```

```text
Text.upper($.sku)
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

## Behavior

The expression keeps its row or group phase. A missing property, `undefined` or `null` produces `null`. A present input gives a present result.

Case conversion can change the length of the string. It uses no locale or Unicode normalization. Polars uses its own Unicode tables. Test the alphabets used in your keys on both engines.

## TypeScript

```ts
<A extends Input, P extends ExprPhase>(value: Expr<A, P>): Expr<Mapped<A, string>, P>
```

### Supporting types

```ts
type Input = string | null | undefined;
```

```ts
type Mapped<A, B> = A extends Missing ? null : B;
```

```ts
type Missing = null | undefined;
```

## See also

- [Expressions](/foldy/docs/expressions.md)

- [Should the catalog be loaded?](/foldy/docs/examples/quality/catalog.md)
- [Which day received the adjustment?](/foldy/docs/examples/frame/preparation.md)

[`Text.trim`](/foldy/docs/reference/frame/Text.trim.md) · [`Text.lower`](/foldy/docs/reference/frame/Text.lower.md) · [`Frame.nUnique`](/foldy/docs/reference/frame/Frame.nUnique.md) · [`Frame.ExprPhase`](/foldy/docs/reference/frame/Frame.ExprPhase.md) · [`Frame.Expr`](/foldy/docs/reference/frame/Frame.Expr.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/text.ts#L11)
