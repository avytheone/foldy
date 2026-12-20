# Distribution

`@foldy/stats` · namespace

Construct a probability distribution from known parameters. As a type, `Distribution` is a union distinguished by `kind`.

```ts
import { Distribution } from "@foldy/stats"
```

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.normal())
console.log(JSON.stringify(law.cdf(0)))
```

Expected output

```json
0.5
```

## Behavior

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

Density, mass, CDF and survival are synchronous. Quantiles and random draws are Effects. Fit parameters from data with `Stats.fitDistribution`. For a sample-based CDF without choosing a family use `Stats.empirical`.

## TypeScript

```ts
type Distribution = ContinuousDistribution | DiscreteDistribution;
```

```ts
kind: "continuous" | "discrete"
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

- [`Distribution.cdf`](/foldy/docs/reference/stats/Distribution/#member-cdf) — Return the probability of a value at or below the threshold. This is a synchronous calculation on an existing law. [Example](/foldy/docs/reference/stats/law.cdf.md)
- [`Distribution.survival`](/foldy/docs/reference/stats/Distribution/#member-survival) — Return the probability of exceeding the threshold strictly. This computes the upper tail directly. [Example](/foldy/docs/reference/stats/law.survival.md)
- [`Distribution.quantile`](/foldy/docs/reference/stats/Distribution/#member-quantile) — Find a threshold for a lower-tail probability. For integer laws, choose the smallest supported value whose CDF reaches the requested probability. [Example](/foldy/docs/reference/stats/law.quantile.md)
- [`Distribution.inverseSurvival`](/foldy/docs/reference/stats/Distribution/#member-inverseSurvival) — Compute a threshold from the upper-tail probability. Small upper probabilities can be supplied directly without losing precision in `1 - q`. [Example](/foldy/docs/reference/stats/law.inverseSurvival.md)
- [`Distribution.draw`](/foldy/docs/reference/stats/Distribution/#member-draw) — Run the `draw` Effect to obtain one random value. This member is a property and takes no parentheses. [Example](/foldy/docs/reference/stats/law.draw.md)
- [`Distribution.sample`](/foldy/docs/reference/stats/Distribution/#member-sample) — Draw a readonly array of observations. The size is a required integer from 0 to 4,294,967,295. Zero produces an empty array. [Example](/foldy/docs/reference/stats/law.sample.md)
- [`Distribution.name`](/foldy/docs/reference/stats/Distribution/#member-name) — Name of the probability family, for example `normal`.
- [`Distribution.mean`](/foldy/docs/reference/stats/Distribution/#member-mean) — Theoretical expectation. A law without a finite mean has `null` here.
- [`Distribution.variance`](/foldy/docs/reference/stats/Distribution/#member-variance) — Theoretical variance, in squared units. `null` if it has no finite value.
- [`Distribution.kind`](/foldy/docs/reference/stats/Distribution/#member-kind) — Discriminant of the law. Use `law.pdf` for a continuous density and `law.pmf` for a discrete mass.

[`Distribution.normal`](/foldy/docs/reference/stats/Distribution.normal.md) · [`Distribution.logNormal`](/foldy/docs/reference/stats/Distribution.logNormal.md) · [`Distribution.uniform`](/foldy/docs/reference/stats/Distribution.uniform.md) · [`Distribution.exponential`](/foldy/docs/reference/stats/Distribution.exponential.md) · [`Distribution.gamma`](/foldy/docs/reference/stats/Distribution.gamma.md) · [`Distribution.beta`](/foldy/docs/reference/stats/Distribution.beta.md) · [`Distribution.weibull`](/foldy/docs/reference/stats/Distribution.weibull.md) · [`Distribution.studentT`](/foldy/docs/reference/stats/Distribution.studentT.md) · [`Distribution.chiSquare`](/foldy/docs/reference/stats/Distribution.chiSquare.md) · [`Distribution.f`](/foldy/docs/reference/stats/Distribution.f.md) · [`Distribution.bernoulli`](/foldy/docs/reference/stats/Distribution.bernoulli.md) · [`Distribution.binomial`](/foldy/docs/reference/stats/Distribution.binomial.md) · [`Distribution.poisson`](/foldy/docs/reference/stats/Distribution.poisson.md) · [`Distribution.geometric`](/foldy/docs/reference/stats/Distribution.geometric.md) · [`Distribution.negativeBinomial`](/foldy/docs/reference/stats/Distribution.negativeBinomial.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`law.inverseSurvival`](/foldy/docs/reference/stats/law.inverseSurvival.md) · [`law.draw`](/foldy/docs/reference/stats/law.draw.md) · [`law.sample`](/foldy/docs/reference/stats/law.sample.md)

### Supporting types

```ts
type Query = (value: number) => number;
```

```ts
type Estimate = Effect.Effect<number, StatsError>;
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`Distribution.normal`](/foldy/docs/reference/stats/Distribution.normal.md) · [`Distribution.poisson`](/foldy/docs/reference/stats/Distribution.poisson.md) · [`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L43)
