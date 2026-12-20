# Distribution.exponential

`@foldy/stats` · function

Model the waiting time to the next independent event at a constant rate.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.exponential({ rate: 4 })
```

Result `Effect.Effect<ContinuousDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.exponential({ rate: 4 }))
console.log(JSON.stringify(law.mean))
```

Expected output

```json
0.25
```

## Behavior

A positive finite `rate` counts events per time unit. The mean waiting time is `1 / rate`. Four events per hour imply a mean wait of one quarter of an hour.

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options: { readonly rate: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L204)
