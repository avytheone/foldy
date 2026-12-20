# law.cdf

`@foldy/stats` · member

Return the probability of a value at or below the threshold. This is a synchronous calculation on an existing law.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md)

```text
law.cdf(0)
```

Result `number`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.normal())
const value = law.cdf(0)
console.log(JSON.stringify(value))
```

Expected output

```json
0.5
```

## Behavior

For counts, the boundary is included. Fractional thresholds use the previous integer. Prefer `law.survival` when the question is how often a high threshold is exceeded, to avoid subtracting nearly equal numbers.

## TypeScript

```ts
(value: number): number
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.empirical`](/foldy/docs/reference/stats/Stats.empirical.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L19)
