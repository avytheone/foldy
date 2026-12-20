# validateMembership

`@foldy/frame/adapter` · function

Require an array of non-null scalar candidates. Numbers must be finite. An empty array is valid. Sparse entries fail.

```ts
import { validateMembership } from "@foldy/frame/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Frame } from "@foldy/frame"
import { validateMembership } from "@foldy/frame/adapter"

try {
  validateMembership([NaN])
} catch (error) {
  if (!(error instanceof Frame.InvalidPlan)) throw error
  console.log(JSON.stringify(error._tag))
}
```

Expected output

```json
"InvalidPlan"
```

## Behavior

Synchronous validation. Invalid options throw `Frame.InvalidPlan` even without rows. An executor must translate this exception into its Effect error channel. The check cannot examine the data.

## TypeScript

```ts
(values: ReadonlyArray<Exclude<Literal, null>>): void
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`expr.isIn`](/foldy/docs/reference/frame/expr.isIn.md) · [`Literal`](/foldy/docs/reference/frame/adapter/Literal.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/frame/src/internal/membership.ts#L4)
