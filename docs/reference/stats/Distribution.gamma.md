# Distribution.gamma

`@foldy/stats` · function

Model positive measurements such as waiting for several arrivals.

```ts
import { Distribution } from "@foldy/stats"
```

```text
Distribution.gamma({ shape: 3, rate: 2 })
```

Result `Effect.Effect<ContinuousDistribution, StatsError>`

## Runnable example

[Install the packages used by the example](/foldy/docs/start.md). Save as `main.ts` in your project and run `bun main.ts`.

```ts
import { Effect } from "effect"
import { Distribution } from "@foldy/stats"

const law = await Effect.runPromise(Distribution.gamma({ shape: 3, rate: 2 }))
console.log(JSON.stringify(law.mean))
```

Expected output

```json
1.5
```

## Behavior

The required `shape` can be fractional. `rate` must be finite and positive. Mean is `shape / rate`. If a source gives a scale instead, take its reciprocal for the rate.

Shape parameters and degrees of freedom must fall in [10⁻⁸, 10⁸].

Run the constructor Effect to validate the parameters and obtain an immutable law. Invalid parameters give `StatsError` with `InvalidArgument`. A defined moment outside the finite Float64 range can give `NumericRange`. No frame or executor is required.

## TypeScript

```ts
(options: { readonly shape: number; readonly rate: number; }): Effect.Effect<ContinuousDistribution, StatsError, never>
```

## See also

- [Demand and distributions](/foldy/docs/distributions.md)

[`ContinuousDistribution`](/foldy/docs/reference/stats/ContinuousDistribution.md) · [`law.pdf`](/foldy/docs/reference/stats/law.pdf.md) · [`law.cdf`](/foldy/docs/reference/stats/law.cdf.md) · [`law.quantile`](/foldy/docs/reference/stats/law.quantile.md) · [`Stats.fitDistribution`](/foldy/docs/reference/stats/Stats.fitDistribution.md) · [`StatsError`](/foldy/docs/reference/stats/StatsError.md)

[Source](https://github.com/avytheone/foldy/blob/main/packages/stats/src/distribution.ts#L229)
