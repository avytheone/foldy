# fail

`@foldy/stats/adapter` · function

Throw a `StatsError` synchronously with a specific reason and message. Use inside `calculation` to expose an expected failure as an Effect.

```ts
import { fail } from "@foldy/stats/adapter"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { calculation, fail } from "@foldy/stats/adapter"

const read = calculation(() => fail("InvalidArgument", "Unknown unit")).pipe(
  Effect.catchTag("StatsError", e => Effect.succeed(e.reason)),
)
console.log(JSON.stringify(await Effect.runPromise(read)))
```

Expected output

```json
"InvalidArgument"
```

## TypeScript

```ts
(reason: StatsErrorReason, message: string): never
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`calculation`](/foldy/docs/reference/stats/adapter/calculation.md) · [`StatsErrorReason`](/foldy/docs/reference/stats/StatsErrorReason.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L14)
