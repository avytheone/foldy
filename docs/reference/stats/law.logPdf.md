# law.logPdf

`@foldy/stats` · member

Return the natural logarithm of the density directly. Zero density gives `-Infinity`.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ContinuousDistribution` · [`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md)

```text
law.logPdf(0.5)
```

Result `number`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform())
const value = law.logPdf(0.5)
console.log(JSON.stringify(value))
```

Expected output

```json
0
```

## Behavior

A density can exceed one or diverge at the boundary. For a probability over an interval, subtract the CDF at the endpoints. Use differences of survival probabilities in a small right tail.

## TypeScript

```ts
(value: number): number
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.logPmf`](/foldy/docs/reference/stats/law.logPmf.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L34)
