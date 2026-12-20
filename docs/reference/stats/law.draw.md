# law.draw

`@foldy/stats` · member

Run the `draw` Effect to obtain one random value. This member is a property and takes no parentheses.

```ts
import { Distribution } from "@foldy/stats"
```

`law: ProbabilityDistribution` · [`ProbabilityDistribution`](/foldy/docs/reference/stats/ProbabilityDistribution.md)

```text
law.draw
```

Result `Effect.Effect<number, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect, Random } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.poisson({ rate: 2 }))
const value = await Effect.runPromise(law.draw.pipe(Random.withSeed("demo")))
console.log(JSON.stringify(value))
```

Expected output

```json
1
```

## Behavior

Effect supplies a default random generator. Wrap the Effect with `Random.withSeed` for a repeatable sequence under the same runtime. Inverse sampling uses finite precision. Very rare events may never appear in a small run.

## TypeScript

```ts
Estimate
```

### Supporting types

```ts
type Estimate = Effect.Effect<number, StatsError>;
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`law.sample`](/foldy/docs/reference/stats/law.sample.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L27)
