# Distribution.poisson

`@foldy/stats` · function

Count independent arrivals within an interval at constant intensity.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.poisson({ rate: 2 })
```

Result `Effect.Effect<DiscreteDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.poisson({ rate: 2 }))
console.log(JSON.stringify(Number(law.pmf(0).toFixed(4))))
```

Expected output

```json
0.1353
```

## Behavior

`rate` in [0, 10⁸] is the expected count in the chosen interval and also its variance. Zero is valid and produces a point mass at zero. Scale the rate if the interval changes.

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options: { readonly rate: number; }): Effect.Effect<DiscreteDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

- [Will eight copies last?](/foldy/docs/examples/stats/stock-risk.md)

[`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md) · [`law.pmf`](/foldy/docs/reference/stats/law.pmf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L327)
