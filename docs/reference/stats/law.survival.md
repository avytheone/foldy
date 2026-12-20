# law.survival

`@foldy/stats` · member

Return the probability of exceeding the threshold strictly. This computes the upper tail directly.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md)

```text
law.survival(0)
```

Result `number`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.bernoulli({ probability: 0.5 }))
const value = law.survival(0)
console.log(JSON.stringify(value))
```

Expected output

```json
0.5
```

## Behavior

For an integer-valued variable, the probability of at least five is `law.survival(4)`. Asking at five excludes five itself.

## TypeScript

```ts
(value: number): number
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

- [Will eight copies last?](/foldy/docs/examples/stats/stock-risk.md)
- [Allow time for the next listener](/foldy/docs/examples/stats/listening-time.md)

[`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.inverseSurvival`](/foldy/docs/reference/stats/law.inverseSurvival.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L21)
