# Distribution.f

`@foldy/stats` · function

Construct an F law for a ratio of scaled variations, as used in an analysis of variance.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.f({ df1: 2, df2: 6 })
```

Result `Effect.Effect<ContinuousDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.f({ df1: 2, df2: 6 }))
console.log(JSON.stringify(law.mean))
```

Expected output

```json
1.5
```

## Behavior

`df1` belongs to the numerator and `df2` to the denominator. The mean is null when `df2 ≤ 2` and variance is null when `df2 ≤ 4`. Swapping the degrees of freedom changes the tail probability.

Shape parameters and degrees of freedom must fall in [10⁻⁸, 10⁸].

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options: { readonly df1: number; readonly df2: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L265)
