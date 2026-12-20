# law.sample

`@foldy/stats` · member

Draw a readonly array of observations. The size is a required integer from 0 to 4,294,967,295. Zero produces an empty array.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md)

```text
law.sample(4)
```

Result `Effect.Effect<ReadonlyArray<number>, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Random } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.poisson({ rate: 2 }))
const value = await Effect.runPromise(law.sample(4).pipe(Random.withSeed("demo")))
console.log(JSON.stringify(value))
```

Expected output

```json
[1,2,0,0]
```

## Behavior

An invalid size gives `InvalidArgument`. Memory grows with the requested size. The allowed upper bound is not a memory budget.

Effect supplies a default random generator. Wrap the Effect with `Random.withSeed` for a repeatable sequence under the same runtime. Inverse sampling uses finite precision. Very rare events may never appear in a small run.

## TypeScript

```ts
(size: number): Effect.Effect<ReadonlyArray<number>, StatsError>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

- [Will eight copies last?](/foldy/docs/examples/stats/stock-risk.md)

[`law.draw`](/foldy/docs/reference/stats/law.draw.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L28)
