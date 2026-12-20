# calculation

`@foldy/stats/adapter` · function

Suspend a synchronous calculation in an Effect. A thrown `StatsError` goes to the typed error channel. Other thrown values remain defects. No executor or service is required.

```ts
import { calculation } from "@foldy/stats/adapter"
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
<A>(run: () => A): Effect.Effect<A, StatsError, never>
```

## See also

- [Writing an adapter](/foldy/docs/adapters.md)

[`fail`](/foldy/docs/reference/stats/adapter/fail.md) · [`result`](/foldy/docs/reference/stats/adapter/result.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/error.ts#L19)
