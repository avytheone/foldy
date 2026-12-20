# ProbabilityDistribution

`@foldy/stats` · type

The common probability API. It includes a name, moments, both tails, inverse queries and random draws. A nonexistent finite mean or variance is represented by null.

```ts
import type { ProbabilityDistribution } from "@foldy/stats"
```

## TypeScript

```ts
interface ProbabilityDistribution {
    readonly name: string;
    readonly mean: number | null;
    readonly variance: number | null;
    readonly cdf: Query;
    readonly survival: Query;
    readonly quantile: (p: number) => Estimate;
    readonly inverseSurvival: (p: number) => Estimate;
    readonly draw: Estimate;
    readonly sample: (size: number) => Effect.Effect<ReadonlyArray<number>, StatsError>;
}
```

- [`ProbabilityDistribution.cdf`](/foldy/docs/reference/stats/ProbabilityDistribution/#member-cdf) — Return the probability of a value at or below the threshold. This is a synchronous calculation on an existing law. [Example](/foldy/docs/reference/stats/law.cdf.md)
- [`ProbabilityDistribution.survival`](/foldy/docs/reference/stats/ProbabilityDistribution/#member-survival) — Return the probability of exceeding the threshold strictly. This computes the upper tail directly. [Example](/foldy/docs/reference/stats/law.survival.md)
- [`ProbabilityDistribution.quantile`](/foldy/docs/reference/stats/ProbabilityDistribution/#member-quantile) — Find a threshold for a lower-tail probability. For integer laws, choose the smallest supported value whose CDF reaches the requested probability. [Example](/foldy/docs/reference/stats/law.quantile.md)
- [`ProbabilityDistribution.inverseSurvival`](/foldy/docs/reference/stats/ProbabilityDistribution/#member-inverseSurvival) — Compute a threshold from the upper-tail probability. Small upper probabilities can be supplied directly without losing precision in `1 - q`. [Example](/foldy/docs/reference/stats/law.inverseSurvival.md)
- [`ProbabilityDistribution.draw`](/foldy/docs/reference/stats/ProbabilityDistribution/#member-draw) — Run the `draw` Effect to obtain one random value. This member is a property and takes no parentheses. [Example](/foldy/docs/reference/stats/law.draw.md)
- [`ProbabilityDistribution.sample`](/foldy/docs/reference/stats/ProbabilityDistribution/#member-sample) — Draw a readonly array of observations. The size is a required integer from 0 to 4,294,967,295. Zero produces an empty array. [Example](/foldy/docs/reference/stats/law.sample.md)
- [`ProbabilityDistribution.name`](/foldy/docs/reference/stats/ProbabilityDistribution/#member-name) — Name of the probability family, for example `normal`.
- [`ProbabilityDistribution.mean`](/foldy/docs/reference/stats/ProbabilityDistribution/#member-mean) — Theoretical expectation. A law without a finite mean has `null` here.
- [`ProbabilityDistribution.variance`](/foldy/docs/reference/stats/ProbabilityDistribution/#member-variance) — Theoretical variance, in squared units. `null` if it has no finite value.

[`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/docs/reference/stats/law.sample.md)

### Supporting types

```ts
type Query = (value: number) => number;
```

```ts
type Estimate = Effect.Effect<number, StatsError>;
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import {
  Distribution, type ProbabilityDistribution,
  type ContinuousDistribution, type DiscreteDistribution,
} from "@foldy/stats"

const greaterThanZero = (law: ProbabilityDistribution) => law.survival(0)
const normal: ContinuousDistribution =
  await Effect.runPromise(Distribution.normal())
const coin: DiscreteDistribution =
  await Effect.runPromise(Distribution.bernoulli({ probability: 0.25 }))
console.log(JSON.stringify({
  tails: [normal, coin].map(greaterThanZero),
  density: Number(normal.pdf(0).toFixed(3)), mass: coin.pmf(0),
}))
```

Expected output

```json
{"tails":[0.5,0.25],"density":0.399,"mass":0.75}
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`law.sample`](/foldy/docs/reference/stats/law.sample.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L13)
