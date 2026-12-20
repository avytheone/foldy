# Distribution.binomial

`@foldy/stats` · function

Count successes in a fixed number of independent trials with the same probability.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.binomial({ trials: 4, probability: 0.5 })
```

Result `Effect.Effect<DiscreteDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.binomial({ trials: 4, probability: 0.5 }))
console.log(JSON.stringify(law.mean))
```

Expected output

```json
2
```

## Behavior

Supply integer `trials` in [0, 10⁸] and `probability` in [0, 1]. Zero trials give zero successes with certainty. To test an observed fraction use `Stats.binomialTest`.

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options: { readonly trials: number; readonly probability: number; }): Effect.Effect<DiscreteDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md) · [`law.pmf`](/foldy/docs/reference/stats/law.pmf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L319)
