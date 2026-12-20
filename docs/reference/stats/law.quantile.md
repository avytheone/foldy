# law.quantile

`@foldy/stats` · member

Find a threshold for a lower-tail probability. For integer laws, choose the smallest supported value whose CDF reaches the requested probability.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md)

```text
law.quantile(0.75)
```

Result `Effect.Effect<number, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform({ max: 8 }))
const value = await Effect.runPromise(law.quantile(0.75))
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

- [Will eight copies last?](/foldy/docs/examples/stats/stock-risk.md)
- [Allow time for the next listener](/foldy/docs/examples/stats/listening-time.md)

[`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.inverseSurvival`](/foldy/docs/reference/stats/law.inverseSurvival.md) · [`Frame.quantile`](/foldy/docs/reference/frame/Frame.quantile.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L23)
