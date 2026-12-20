# Distribution.uniform

`@foldy/stats` · function

Give equal probability to equal-length intervals inside a finite range.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.uniform({ min: 2, max: 6 })
```

Result `Effect.Effect<ContinuousDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.uniform({ min: 2, max: 6 }))
console.log(JSON.stringify(law.pdf(4)))
```

Expected output

```json
0.25
```

## Behavior

`min` defaults to 0 and `max` to 1. The width must be finite and positive. The density is the reciprocal of the width inside the range and zero outside.

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options?: { readonly min?: number; readonly max?: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L187)
