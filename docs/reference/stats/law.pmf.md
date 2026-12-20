# law.pmf

`@foldy/stats` · member

Return the probability of a discrete outcome exactly equal to the argument. Noninteger outcomes have zero mass.

```ts
import { Distribution } from "@foldy/stats"
```

`law: DiscreteDistribution` · [`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md)

```text
law.pmf(1)
```

Result `number`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.bernoulli({ probability: 0.25 }))
const value = law.pmf(1)
console.log(JSON.stringify(value))
```

Expected output

```json
0.25
```

## Behavior

Integers outside the support also give zero. NaN propagates. To include every outcome up to this one, call `law.cdf`.

## TypeScript

```ts
(value: number): number
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md) · [`law.logPmf`](/foldy/docs/reference/stats/law.logPmf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L39)
