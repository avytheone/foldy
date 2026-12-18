# How long do deliveries take?

The observed 90th percentile is 20 days. Linear interpolation gives 17 days on the same four measurements.

[Setup](/foldy/docs/start.md). Run from the repository root.

```sh
bun packages/frame/examples/quantile.ts
```

[frame/examples/quantile.ts](https://github.com/avytheone/foldy/blob/main/packages/frame/examples/quantile.ts)

```ts
import { Effect } from "effect"
import { Frame } from "@foldy/frame"

// How many days should we allow for 90% of shipments? One arrival date is unknown.
const leadDays = Frame.fromValues([2, 4, null, 10, 20])
const estimates = Effect.all({
  observed: Frame.quantile(leadDays, 0.9, { method: "nearestRank", empty: "null" }),
  interpolated: Frame.quantile(leadDays, 0.9, { method: "linear", empty: "null" }),
})

console.log(JSON.stringify(await Effect.runPromise(estimates.pipe(Effect.provide(Frame.local))), null, 2))
```

How much time should you allow for 95% of requests to finish? Sort the durations and look up the 95th percentile (p95). A cutoff for a chosen fraction is called a quantile. The median marks the halfway point. A higher percentile tells you more about long waits.

[Groups and quantiles](/foldy/docs/aggregation.md)

## API in this code

[`Frame.fromValues`](/foldy/docs/reference/frame/Frame.fromValues.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`Frame.local`](/foldy/docs/reference/frame/Frame.local.md)
