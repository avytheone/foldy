# Distribution.studentT

`@foldy/stats` · function

Construct a Student t law centered at zero with unit scale. Use it for standardized errors with estimated spread.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.studentT({ df: 2 })
```

Result `Effect.Effect<ContinuousDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.studentT({ df: 2 }))
console.log(JSON.stringify([law.mean, law.variance]))
```

Expected output

```json
[0,null]
```

## Behavior

Specify `df`. The mean is null at one degree of freedom or less. Variance is null at two or fewer and `df / (df - 2)` otherwise. Unit scale does not imply unit variance.

Shape parameters and degrees of freedom must fall in [10⁻⁸, 10⁸].

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options: { readonly df: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L251)
