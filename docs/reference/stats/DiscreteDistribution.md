# DiscreteDistribution

`@foldy/stats` · type

An integer-valued law with `kind: "discrete"`. `pmf(k)` is the probability of exactly `k`. The cumulative probability jumps at supported integers.

```ts
import type { DiscreteDistribution } from "@foldy/stats"
```

## TypeScript

```ts
interface DiscreteDistribution extends ProbabilityDistribution {
    readonly kind: "discrete";
    readonly pmf: Query;
    readonly logPmf: Query;
}
```

```ts
name: string
mean: number | null
variance: number | null
cdf: Query
survival: Query
quantile: (p: number) => Estimate
inverseSurvival: (p: number) => Estimate
draw: Estimate
sample: (size: number) => Effect.Effect<ReadonlyArray<number>, StatsError>
```

- [`DiscreteDistribution.cdf`](/foldy/docs/reference/stats/DiscreteDistribution/#member-cdf) — Return the probability of a value at or below the threshold. This is a synchronous calculation on an existing law. [Example](/foldy/docs/reference/stats/law.cdf.md)
- [`DiscreteDistribution.survival`](/foldy/docs/reference/stats/DiscreteDistribution/#member-survival) — Return the probability of exceeding the threshold strictly. This computes the upper tail directly. [Example](/foldy/docs/reference/stats/law.survival.md)
- [`DiscreteDistribution.quantile`](/foldy/docs/reference/stats/DiscreteDistribution/#member-quantile) — Find a threshold for a lower-tail probability. For integer laws, choose the smallest supported value whose CDF reaches the requested probability. [Example](/foldy/docs/reference/stats/law.quantile.md)
- [`DiscreteDistribution.inverseSurvival`](/foldy/docs/reference/stats/DiscreteDistribution/#member-inverseSurvival) — Compute a threshold from the upper-tail probability. Small upper probabilities can be supplied directly without losing precision in `1 - q`. [Example](/foldy/docs/reference/stats/law.inverseSurvival.md)
- [`DiscreteDistribution.draw`](/foldy/docs/reference/stats/DiscreteDistribution/#member-draw) — Run the `draw` Effect to obtain one random value. This member is a property and takes no parentheses. [Example](/foldy/docs/reference/stats/law.draw.md)
- [`DiscreteDistribution.sample`](/foldy/docs/reference/stats/DiscreteDistribution/#member-sample) — Draw a readonly array of observations. The size is a required integer from 0 to 4,294,967,295. Zero produces an empty array. [Example](/foldy/docs/reference/stats/law.sample.md)
- [`DiscreteDistribution.name`](/foldy/docs/reference/stats/DiscreteDistribution/#member-name) — Name of the probability family, for example `normal`.
- [`DiscreteDistribution.mean`](/foldy/docs/reference/stats/DiscreteDistribution/#member-mean) — Theoretical expectation. A law without a finite mean has `null` here.
- [`DiscreteDistribution.variance`](/foldy/docs/reference/stats/DiscreteDistribution/#member-variance) — Theoretical variance, in squared units. `null` if it has no finite value.
- [`DiscreteDistribution.kind`](/foldy/docs/reference/stats/DiscreteDistribution/#member-kind) — Discriminant of the law. Use `law.pdf` for a continuous density and `law.pmf` for a discrete mass.
- [`DiscreteDistribution.pmf`](/foldy/docs/reference/stats/DiscreteDistribution/#member-pmf) — Return the probability of a discrete outcome exactly equal to the argument. Noninteger outcomes have zero mass. [Example](/foldy/docs/reference/stats/law.pmf.md)
- [`DiscreteDistribution.logPmf`](/foldy/docs/reference/stats/DiscreteDistribution/#member-logPmf) — Compute the natural logarithm of a discrete mass. Impossible outcomes give `-Infinity`. [Example](/foldy/docs/reference/stats/law.logPmf.md)

[`law.pmf`](/foldy/docs/reference/stats/law.pmf.md) · [`law.logPmf`](/foldy/docs/reference/stats/law.logPmf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/docs/reference/stats/law.sample.md)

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

[`Distribution.binomial`](/foldy/docs/reference/stats/Distribution.binomial.md) · [`law.pmf`](/foldy/docs/reference/stats/law.pmf.md) · [`law.logPmf`](/foldy/docs/reference/stats/law.logPmf.md) · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L37)
