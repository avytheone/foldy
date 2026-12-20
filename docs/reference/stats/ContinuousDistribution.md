# ContinuousDistribution

`@foldy/stats` · type

A continuous law with `kind: "continuous"`. `pdf` and `logPdf` return density and log density at a point.

```ts
import type { ContinuousDistribution } from "@foldy/stats"
```

## TypeScript

```ts
interface ContinuousDistribution extends ProbabilityDistribution {
    readonly kind: "continuous";
    readonly pdf: Query;
    readonly logPdf: Query;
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

- [`ContinuousDistribution.cdf`](/foldy/docs/reference/stats/ContinuousDistribution/#member-cdf) — Return the probability of a value at or below the threshold. This is a synchronous calculation on an existing law. [Example](/foldy/docs/reference/stats/law.cdf.md)
- [`ContinuousDistribution.survival`](/foldy/docs/reference/stats/ContinuousDistribution/#member-survival) — Return the probability of exceeding the threshold strictly. This computes the upper tail directly. [Example](/foldy/docs/reference/stats/law.survival.md)
- [`ContinuousDistribution.quantile`](/foldy/docs/reference/stats/ContinuousDistribution/#member-quantile) — Find a threshold for a lower-tail probability. For integer laws, choose the smallest supported value whose CDF reaches the requested probability. [Example](/foldy/docs/reference/stats/law.quantile.md)
- [`ContinuousDistribution.inverseSurvival`](/foldy/docs/reference/stats/ContinuousDistribution/#member-inverseSurvival) — Compute a threshold from the upper-tail probability. Small upper probabilities can be supplied directly without losing precision in `1 - q`. [Example](/foldy/docs/reference/stats/law.inverseSurvival.md)
- [`ContinuousDistribution.draw`](/foldy/docs/reference/stats/ContinuousDistribution/#member-draw) — Run the `draw` Effect to obtain one random value. This member is a property and takes no parentheses. [Example](/foldy/docs/reference/stats/law.draw.md)
- [`ContinuousDistribution.sample`](/foldy/docs/reference/stats/ContinuousDistribution/#member-sample) — Draw a readonly array of observations. The size is a required integer from 0 to 4,294,967,295. Zero produces an empty array. [Example](/foldy/docs/reference/stats/law.sample.md)
- [`ContinuousDistribution.name`](/foldy/docs/reference/stats/ContinuousDistribution/#member-name) — Name of the probability family, for example `normal`.
- [`ContinuousDistribution.mean`](/foldy/docs/reference/stats/ContinuousDistribution/#member-mean) — Theoretical expectation. A law without a finite mean has `null` here.
- [`ContinuousDistribution.variance`](/foldy/docs/reference/stats/ContinuousDistribution/#member-variance) — Theoretical variance, in squared units. `null` if it has no finite value.
- [`ContinuousDistribution.kind`](/foldy/docs/reference/stats/ContinuousDistribution/#member-kind) — Discriminant of the law. Use `law.pdf` for a continuous density and `law.pmf` for a discrete mass.
- [`ContinuousDistribution.pdf`](/foldy/docs/reference/stats/ContinuousDistribution/#member-pdf) — Evaluate a continuous density at a point. The result is a number in inverse measurement units. [Example](/foldy/docs/reference/stats/law.pdf.md)
- [`ContinuousDistribution.logPdf`](/foldy/docs/reference/stats/ContinuousDistribution/#member-logPdf) — Return the natural logarithm of the density directly. Zero density gives `-Infinity`. [Example](/foldy/docs/reference/stats/law.logPdf.md)

[`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.logPdf`](/foldy/docs/reference/stats/law.logPdf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/docs/reference/stats/law.sample.md)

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

## Behavior

A density can exceed one or diverge at the boundary. For a probability over an interval, subtract the CDF at the endpoints. Use differences of survival probabilities in a small right tail.

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`Distribution.normal`](/foldy/docs/reference/stats/Distribution.normal.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.logPdf`](/foldy/docs/reference/stats/law.logPdf.md) · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L31)
