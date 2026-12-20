# Distribution.geometric

`@foldy/stats` · function

Count trials through the first success. The smallest possible answer is one.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.geometric({ probability: 0.25 })
```

Result `Effect.Effect<DiscreteDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.geometric({ probability: 0.25 }))
console.log(JSON.stringify(law.mean))
```

Expected output

```json
4
```

## Behavior

`probability` must be in (0, 1]. Expect `1 / probability` trials. To count failures alone use `Distribution.negativeBinomial` with one required success.

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options: { readonly probability: number; }): Effect.Effect<DiscreteDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md) · [`law.pmf`](/foldy/docs/reference/stats/law.pmf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L340)
