# selecting

`@foldy/stats/adapter` · function

Run a synchronous selector. Preserve existing `StatsError` instances. Wrap other exceptions in `SelectorFailed`, keeping the cause and naming the role. Use `calculation` to handle the result through Effect.

```ts
import { selecting } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { rowExpressionScope } from "@foldy/frame/adapter"
import { calculation, selecting } from "@foldy/stats/adapter"

const { fields } = rowExpressionScope<{ seconds: number }>()
const duration = (unit: string) => selecting("duration", () => {
  if (unit === "s") return fields.seconds
  if (unit === "min") return fields.seconds.div(60)
  throw new RangeError("Unknown time unit")
})
const attempt = calculation(() => duration("days"))
const error = await Effect.runPromise(Effect.flip(attempt))
console.log(JSON.stringify([error.reason, error.cause instanceof RangeError]))
```

Expected output

```json
["SelectorFailed",true]
```

## TypeScript

```ts
<B>(name: string, run: () => B): B
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`column`](/foldy/docs/reference/stats/adapter/column.md) · [`calculation`](/foldy/docs/reference/stats/adapter/calculation.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/internal/columns.ts#L61)
