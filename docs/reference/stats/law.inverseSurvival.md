# law.inverseSurvival

`@foldy/stats` · member

Compute a threshold from the upper-tail probability. Small upper probabilities can be supplied directly without losing precision in `1 - q`.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md)

```text
law.inverseSurvival(0.25)
```

Result `Effect.Effect<number, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform({ max: 8 }))
const value = await Effect.runPromise(law.inverseSurvival(0.25))
console.log(JSON.stringify(value))
```

Expected output

```json
6
```

## Behavior

Use a finite probability between zero and one inclusive. Endpoints can give infinite quantiles. An invalid probability fails with `StatsError` (`InvalidArgument`). An unrepresentable interior result can fail with `NumericRange`.

## TypeScript

```ts
(p: number): Estimate
```

### Supporting types

```ts
type Estimate = Effect.Effect<number, StatsError>;
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`law.survival`](/foldy/docs/reference/stats/law.survival.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L25)
