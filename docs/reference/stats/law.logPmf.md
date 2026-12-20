# law.logPmf

`@foldy/stats` · member

Compute the natural logarithm of a discrete mass. Impossible outcomes give `-Infinity`.

```ts
import { Distribution } from "@foldy/stats"
```

`law: DiscreteDistribution` · [`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md)

```text
law.logPmf(0)
```

Result `number`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.poisson({ rate: 3 }))
const value = law.logPmf(0)
console.log(JSON.stringify(value))
```

Expected output

```json
-3
```

## Behavior

Use this directly when adding log likelihoods. Taking a logarithm after a very small mass rounds to zero can erase a finite answer.

## TypeScript

```ts
(value: number): number
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`DiscreteDistribution`](/foldy/docs/reference/stats/DiscreteDistribution.md) · [`law.pmf`](/foldy/docs/reference/stats/law.pmf.md) · [`law.logPdf`](/foldy/docs/reference/stats/law.logPdf.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L40)
