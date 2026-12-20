# law.pdf

`@foldy/stats` · member

Evaluate a continuous density at a point. The result is a number in inverse measurement units.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ContinuousDistribution` · [`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md)

```text
law.pdf(2)
```

Result `number`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform({ max: 4 }))
const value = law.pdf(2)
console.log(JSON.stringify(value))
```

Expected output

```json
0.25
```

## Behavior

A density can exceed one or diverge at the boundary. For a probability over an interval, subtract the CDF at the endpoints. Use differences of survival probabilities in a small right tail.

## TypeScript

```ts
(value: number): number
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`law.logPdf`](/foldy/docs/reference/stats/law.logPdf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L33)
