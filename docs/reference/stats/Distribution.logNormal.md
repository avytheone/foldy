# Distribution.logNormal

`@foldy/stats` · function

Model a positive variable whose natural logarithm follows a normal law.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.logNormal()
```

Result `Effect.Effect<ContinuousDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.logNormal())
console.log(JSON.stringify(law.cdf(1)))
```

Expected output

```json
0.5
```

## Behavior

Set the finite `meanLog` (default 0) and positive finite `stdDevLog` (default 1) on the logarithmic scale. The median in original units is `exp(meanLog)`. The mean is higher, which matters for right-skewed durations.

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options?: { readonly meanLog?: number; readonly stdDevLog?: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L168)
